/* Couche cloud facultative — Supabase Auth, espace familial partagé, temps réel. */
(() => {
  const cfg = window.NEXTTASK_CONFIG || {};
  const configured = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase?.createClient);
  let client = null, spaceId = null, channel = null, saveTimer = null, saveResolve = null, initContext = null, activeUser = null;
  const api = {
    configured,
    isReady: false,
    user: null,
    async init(context) {
      initContext = context;
      if (!configured) { context.onStatus("Local", false); return; }
      client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      const { data } = await client.auth.getSession();
      if (data.session?.user) await attachUser(data.session.user);
      // Les méthodes de connexion appellent attachUser explicitement. On écoute ici la déconnexion
      // afin d'éviter deux créations d'espace concurrentes lors d'un premier login.
      client.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") { activeUser = null; api.user = null; api.isReady = false; spaceId = null; if (channel) client.removeChannel(channel); channel = null; context.onStatus("Déconnecté", false); }
      });
    },
    async signIn(email, password) {
      if (!configured) throw new Error("Supabase n'est pas configuré.");
      const { data, error } = await client.auth.signInWithPassword({ email, password }); if (error) throw error; await attachUser(data.user); return data;
    },
    async signUp(email, password, displayName) {
      if (!configured) throw new Error("Supabase n'est pas configuré.");
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { display_name: displayName } } }); if (error) throw error;
      if (data.session?.user) await attachUser(data.user);
      else throw new Error("Compte créé. Vérifie ton email pour confirmer ton inscription, puis connecte-toi.");
      return data;
    },
    async signInOAuth(provider) {
      if (!configured) throw new Error("Supabase n'est pas configuré.");
      const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin + window.location.pathname } }); if (error) throw error;
    },
    async signOut() { if (client) { const { error } = await client.auth.signOut(); if (error) throw error; } },
    async updateMyName(name) { if (!client || !spaceId || !activeUser) return; const { error } = await client.from("nexttask_space_members").update({ display_name: name }).eq("space_id", spaceId).eq("user_id", activeUser.id); if (error) throw error; },
    async removeMember(userId) { if (!client || !spaceId || !activeUser) throw new Error("Le groupe familial n'est pas connecté."); if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(userId))) return false; const { data, error } = await client.rpc("remove_nexttask_space_member", { p_user_id: userId }); if (error) throw error; return data === true; },
    async joinFamily(code, displayName) {
      if (!activeUser) throw new Error("Connecte-toi avant de rejoindre une famille.");
      const { data, error } = await client.rpc("join_nexttask_space", { p_invite_code: code.trim().toUpperCase(), p_display_name: displayName || "Membre" });
      if (error) throw error;
      await loadSpace(typeof data === "string" ? data : data?.space_id || data?.id);
    },
    saveData(nextState) {
      if (!client || !spaceId || !api.isReady) return Promise.resolve();
      clearTimeout(saveTimer);
      if (saveResolve) { saveResolve(); saveResolve = null; }
      const snapshot = structuredClone(nextState);
      return new Promise((resolve, reject) => {
        saveResolve = resolve;
        saveTimer = setTimeout(async () => {
          saveResolve = null;
          try {
            const { error } = await client.from("nexttask_spaces").update({ data: snapshot, name: snapshot.family?.name || "Ma famille", updated_at: new Date().toISOString() }).eq("id", spaceId);
            if (error) throw error;
            resolve();
          } catch (error) { initContext?.onStatus("À resynchroniser", false); reject(error); }
        }, 450);
      });
    }
  };

  async function attachUser(user) {
    if (!user || activeUser?.id === user.id && api.isReady) return;
    activeUser = user; api.user = user;
    const local = initContext.getState();
    const displayName = user.user_metadata?.display_name || user.user_metadata?.full_name || local.profile?.name || "Membre";
    initContext.applyProfile?.(user, displayName);
    try {
      const { data: membership, error: memberError } = await client.from("nexttask_space_members").select("space_id,display_name,role").eq("user_id", user.id).limit(1).maybeSingle();
      if (memberError) throw memberError;
      if (membership?.space_id) await loadSpace(membership.space_id);
      else {
        const initialData = initContext.getState();
        const { data, error } = await client.rpc("create_nexttask_space", { p_name: initialData.family?.name || "Ma famille", p_display_name: displayName, p_initial_data: initialData });
        if (error) throw error;
        const id = typeof data === "string" ? data : data?.space_id || data?.id;
        if (!id) throw new Error("L'espace familial n'a pas pu être créé.");
        await loadSpace(id);
      }
    } catch (error) { console.error("NextTask cloud:", error); api.isReady=false; initContext.onStatus("Cloud à configurer", false); throw error; }
  }

  async function loadSpace(id) {
    if (!id) throw new Error("Identifiant d'espace familial manquant.");
    const { data: space, error } = await client.from("nexttask_spaces").select("id,name,invite_code,data").eq("id", id).single();
    if (error) throw error;
    spaceId = space.id;
    const { data: membershipRows } = await client.from("nexttask_space_members").select("user_id,display_name,role").eq("space_id", spaceId);
    let remote = space.data || initContext.getState();
    remote.family = { ...(remote.family || {}), name: space.name, inviteCode: space.invite_code };
    remote.profile = { ...(remote.profile || {}), id: activeUser.id };
    remote.members = Array.isArray(remote.members) ? remote.members : [];
    const ownRow = (membershipRows || []).find(row => row.user_id === activeUser.id);
    if (ownRow?.display_name) remote.profile.name = ownRow.display_name;
    for (const row of membershipRows || []) {
      if (remote.members.some(m => m.id === row.user_id)) { const existing = remote.members.find(m => m.id === row.user_id); existing.name = row.display_name || existing.name; existing.role = row.role || existing.role; }
      else {
        remote.members.push({ id: row.user_id, name: row.display_name || "Membre", role: row.role || "member", color: "blue", preferences: [], availability: Object.fromEntries([0,1,2,3,4,5,6].map(day=>[day,{enabled:day>=1&&day<=5,start:"17:00",end:"20:00"}])) });
      }
    }
    initContext.onState(remote); api.isReady = true; initContext.onStatus("Synchronisé", true);
    if (channel) await client.removeChannel(channel);
    channel = client.channel(`nexttask-space-${spaceId}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "nexttask_spaces", filter: `id=eq.${spaceId}` }, payload => {
      if (payload.new?.data && payload.new.updated_at !== remote.meta?.updatedAt) { remote = payload.new.data; remote.family = { ...(remote.family || {}), name: payload.new.name, inviteCode: payload.new.invite_code }; initContext.onState(remote); }
    }).subscribe();
  }
  window.NextTaskCloud = api;
})();
