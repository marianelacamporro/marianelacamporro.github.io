/* Datos compartidos entre la web (index.html) y el panel (admin.html).
   - Sin API_URL: modo demostración, todo se guarda en este navegador.
   - Con API_URL (la URL del Apps Script publicado): reservas reales con Google Calendar y Meet. */
(function () {
  const API_URL = 'https://script.google.com/macros/s/AKfycbyTqKV15MQFTmkj6j2qle6_Kvlc2f367PrKhWaMAjpBV-ZIL92YYdciYMGjdLMOkGUg/exec'; // pegar acá la URL /exec del Apps Script al publicar
  // Firebase (proyecto de Marianela): base de datos y acceso al panel. Son datos públicos de conexión, no claves secretas.
  const FIREBASE = { apiKey: 'AIzaSyCPCBe0ZoaV7cnspqy1ofBvVKFDhgEw40Q', authDomain: 'marianela-camporro.firebaseapp.com', projectId: 'marianela-camporro', appId: '1:812364399877:web:79b89e2a61ff8ad8e1236c' };
  const DUENIA = 'coachmarianc@gmail.com';
  const TZ = '-03:00'; // Argentina, sin horario de verano
  const K = { config: 'mc_config_v7', reservas: 'mc_reservas_v1', contactos: 'mc_contactos_v1', propuestas: 'mc_propuestas_v1', inscripciones: 'mc_inscripciones_v1', actual: 'mc_propuesta_actual', notas: 'mc_notas_v1' };

  const PREDETERMINADO = {
    marca: {
      nombre: 'Marianela Camporro',
      titulo: 'Máster Coach en Relaciones Afectivas',
      whatsapp: '5492644438501',
      sitio: '', // dirección pública de la web, para los enlaces de los correos
      email: 'coachmarianc@gmail.com',
      instagram: 'https://www.instagram.com/coachmarianc/',
      tiktok: 'https://tiktok.com/@coachmarianc',
      linkedin: 'https://www.linkedin.com/in/marianela-camporro-pe%C3%B1aloza-4110a4333',
      facebook: 'https://www.facebook.com/share/19L8hTc8zu/'
    },
    textos: {
      heroA: 'Cambiar de pareja no cambia el patrón.',
      heroB: 'Reestructurar el molde desde adentro, sí.',
      heroSub: 'Acompaño a personas y parejas a dejar de repetir los mismos vínculos. Con base científica y 100% online.',
      aviso: ''
    },
    servicios: [
      { id: 'llamada', nombre: 'Llamada gratis', desc: 'Me contás qué te pasa, te cuento cómo trabajo y vemos si te puedo ayudar.', dur: 15, precio: 0, precioUsd: '', moneda: 'ARS', activo: true, destacado: true },
      { id: 'diagnostica', nombre: 'Sesión diagnóstica', desc: 'Mapeamos tu historia afectiva y tus patrones. Es la sesión 1 del programa.', dur: 60, precio: 60000, precioUsd: 60, moneda: 'ARS', activo: true, publico: false, destacado: false },
      { id: 'individual', nombre: 'Sesión individual', desc: 'Uno a uno, sobre tu historia afectiva y tus patrones.', dur: 60, precio: '', precioUsd: '', moneda: 'ARS', activo: false, publico: false, destacado: false },
      { id: 'pareja', nombre: 'Sesión de pareja', desc: 'Para los dos: entender la dinámica y aprender a comunicarse.', dur: 75, precio: '', precioUsd: '', moneda: 'ARS', activo: false, publico: false, destacado: false }
    ],
    // Programa: lo que queda después de la sesión diagnóstica. `precio` es el valor de lista de esas sesiones.
    programa: { precio: 600000, precioUsd: 600, moneda: 'ARS', sesiones: 9, dur: 60, planes: [{ cuotas: 1, dto: 15 }, { cuotas: 2, dto: 10 }, { cuotas: 3, dto: 0 }] },
    // 0 = domingo … 6 = sábado. Cada tramo es [desde, hasta].
    horarios: { 0: [], 1: [['08:00', '20:00']], 2: [['08:00', '20:00']], 3: [['08:00', '20:00']], 4: [['08:00', '20:00']], 5: [['08:00', '20:00']], 6: [] },
    // gratisPorSemana: tope real de sesiones sin cargo por semana (0 = sin tope). La web muestra cuántas quedan.
    reglas: { anticipacionHoras: 24, ventanaDias: 14, descansoMin: 15, cadaMin: 30, gratisPorSemana: 4 },
    bloqueos: ['2026-12-31', '2027-01-01'],
    // Con alias cargado, las sesiones con precio se pagan por transferencia y quedan pendientes hasta aprobar el comprobante.
    pago: { alias: 'soda.vivo.aires.mp', titular: 'Marianela Camporro Peñaloza', nota: 'CVU 0000003100035565271738', aliasUsd: '', notaUsd: '' },
    // Los precios no se publican: se informan en la llamada y al momento de pagar.
    web: { mostrarPrecios: false, regalo: { titulo: 'Cuando el desborde te gana', url: 'https://drive.google.com/file/d/12h9txKU2yZOTdmFwWP2ak3fkLAuIzEXm/view' } },
    enlaces: [
      { titulo: 'Agendar mi llamada gratis · 15 min', url: '#agenda', activo: true },
      { titulo: 'Descubrí tu estilo de apego · test de 1 minuto', url: '#test', activo: true },
      { titulo: 'Programa de Reestructuración Afectiva', url: '#programa', activo: true },
      { titulo: 'Lo que dicen quienes hicieron el proceso', url: '#testimonios', activo: true },
      { titulo: 'Nota en Revista Caras', url: 'https://caras.perfil.com/noticias/caras-like/marianela-camporro-master-en-vinculos-afectivos-coaching-con-base-cientifica-y-emocional.phtml', activo: true }
    ]
  };

  const leer = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const clon = o => JSON.parse(JSON.stringify(o));
  const nuevoId = p => p + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 36).toString(36).toUpperCase();
  // Completa con los valores predeterminados lo que falte en una configuración guardada antes.
  function completar(c) {
    const d = clon(PREDETERMINADO);
    if (!c || typeof c !== 'object') return d;
    for (const k of Object.keys(d)) {
      if (c[k] === undefined) continue;
      d[k] = (Array.isArray(d[k]) || typeof d[k] !== 'object') ? c[k] : Object.assign(d[k], c[k]);
    }
    return d;
  }

  /* ---- Panel con datos reales: lee y escribe directo en Firestore, con la sesión de Firebase ---- */
  let fb;
  function sdk() {
    if (fb) return fb;
    const traer = u => new Promise((ok, mal) => { const e = document.createElement('script'); e.src = 'https://www.gstatic.com/firebasejs/10.14.1/' + u; e.onload = ok; e.onerror = () => mal(new Error('Sin conexión.')); document.head.appendChild(e); });
    return fb = (async () => {
      await traer('firebase-app-compat.js'); await Promise.all([traer('firebase-auth-compat.js'), traer('firebase-firestore-compat.js')]);
      window.firebase.initializeApp(FIREBASE);
      return { auth: window.firebase.auth(), db: window.firebase.firestore() };
    })();
  }
  const col = async n => (await (await sdk()).db.collection(n).get()).docs.map(d => Object.assign({ id: d.id }, d.data()));
  const ficha = async () => { const u = (await sdk()).auth.currentUser; if (!u) throw new Error('La sesión venció. Volvé a entrar.'); return u.getIdToken(); };
  const ERRORES = { 'auth/wrong-password': 'Clave incorrecta.', 'auth/invalid-credential': 'Clave incorrecta.', 'auth/invalid-login-credentials': 'Clave incorrecta.', 'auth/user-not-found': 'El panel todavía no tiene clave. Creala con el enlace de abajo.',
    'auth/too-many-requests': 'Demasiados intentos. Probá de nuevo en unos minutos.', 'auth/email-already-in-use': 'El panel ya tiene clave. Entrá con ella.', 'auth/weak-password': 'La clave tiene que tener al menos 6 caracteres.',
    'auth/requires-recent-login': 'Por seguridad, salí del panel, volvé a entrar y cambiá la clave enseguida.', 'auth/network-request-failed': 'Sin conexión.', 'permission-denied': 'Esta cuenta no tiene permiso.' };
  const claro = e => new Error(ERRORES[e && e.code] || (e && e.message) || 'No se pudo completar la operación.');

  async function api(accion, datos) {
    const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ accion }, datos || {})) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'No se pudo completar la operación.');
    return j;
  }

  const pad = n => String(n).padStart(2, '0');
  const aMin = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const aHora = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  // "Hoy" en Argentina como YYYY-MM-DD, sin importar dónde esté quien mira.
  function fechaAR(d) { const t = new Date((d || new Date()).getTime() - 3 * 3600e3); return t.toISOString().slice(0, 10); }
  function sumarDias(f, n) { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  const diaSemana = f => new Date(f + 'T12:00:00Z').getUTCDay();
  // Lunes de la semana de una fecha: sirve para contar el cupo semanal.
  const lunes = f => sumarDias(f, -((diaSemana(f) + 6) % 7));
  const instante = (f, h) => new Date(f + 'T' + h + ':00' + TZ);

  /* Turnos libres de una fecha (hora argentina) para un servicio de `dur` minutos.
     `ocupado` = lista de {inicio, fin} en milisegundos. */
  function turnos(config, fecha, dur, ocupado, ahora) {
    const r = config.reglas, hoy = fechaAR(ahora);
    if (fecha < hoy || fecha > sumarDias(hoy, r.ventanaDias)) return [];
    if ((config.bloqueos || []).includes(fecha)) return [];
    const minimo = (ahora || new Date()).getTime() + r.anticipacionHoras * 3600e3;
    const desc = r.descansoMin * 60e3, out = [];
    for (const [desde, hasta] of (config.horarios[diaSemana(fecha)] || [])) {
      for (let m = aMin(desde); m + dur <= aMin(hasta); m += r.cadaMin) {
        const ini = instante(fecha, aHora(m)).getTime(), fin = ini + dur * 60e3;
        if (ini < minimo) continue;
        if (ocupado.some(o => ini < o.fin + desc && fin + desc > o.inicio)) continue;
        out.push(aHora(m));
      }
    }
    return out;
  }
  const ocupadoDe = reservas => reservas.filter(x => x.estado !== 'cancelada').map(x => { const i = new Date(x.inicio).getTime(); return { inicio: i, fin: i + x.dur * 60e3 }; });
  const dinero = (n, moneda) => (moneda === 'USD' ? 'USD ' : '$ ') + Math.round(n).toLocaleString('es-AR');

  const Datos = {
    demo: !API_URL, K, PREDETERMINADO, fechaAR, sumarDias, diaSemana, lunes, instante, turnos, ocupadoDe, aMin, aHora, clon, dinero,

    async config() {
      // La configuración se lee directo de la base: es pública y responde en décimas de segundo.
      if (API_URL) { try { const r = await fetch('https://firestore.googleapis.com/v1/projects/' + FIREBASE.projectId + '/databases/(default)/documents/config/actual?key=' + FIREBASE.apiKey);
        const d = r.ok ? await r.json() : null, t = d && d.fields && d.fields.json && d.fields.json.stringValue; return completar(t ? JSON.parse(t) : null); } catch (e) { /* si falla, se muestra lo predeterminado */ } }
      return completar(leer(K.config, null));
    },
    async guardarConfig(c, clave) {
      if (API_URL) { try { await (await sdk()).db.doc('config/actual').set({ json: JSON.stringify(c) }); return { ok: true }; } catch (e) { throw claro(e); } }
      if (!escribir(K.config, c)) throw new Error('Este navegador no permite guardar.');
      return { ok: true };
    },
    async ocupado(desde, hasta) {
      // La lista trae además `.gratis`: los inicios de las sesiones sin cargo ya tomadas.
      if (API_URL) { const j = await api('ocupado', { desde, hasta }); j.ocupado.gratis = j.gratis || []; return j.ocupado; }
      const todas = leer(K.reservas, []), o = ocupadoDe(todas);
      const sinCargo = completar(leer(K.config, null)).servicios.filter(x => x.precio !== '' && Number(x.precio) === 0).map(x => x.id);
      o.gratis = todas.filter(x => x.estado !== 'cancelada' && sinCargo.includes(x.servicioId)).map(x => x.inicio);
      return o;
    },
    async reservar(r) {
      if (API_URL) return (await api('reservar', r)).reserva;
      const todas = leer(K.reservas, []);
      const ini = new Date(r.inicio).getTime(), fin = ini + r.dur * 60e3;
      if (ocupadoDe(todas).some(o => ini < o.fin && fin > o.inicio)) throw new Error('Ese horario se acaba de ocupar. Elegí otro.');
      const nueva = Object.assign({ id: nuevoId('R'), estado: r.pendientePago ? 'pendiente' : 'confirmada', creada: new Date().toISOString(), meet: '' }, r);
      todas.push(nueva);
      if (!escribir(K.reservas, todas)) throw new Error('Este navegador no permite guardar la reserva.');
      return nueva;
    },
    // Comprobante de transferencia de una reserva.
    async adjuntar(id, comprobante, moneda) {
      if (API_URL) return api('adjuntar', { id, comprobante, moneda });
      const todas = leer(K.reservas, []), x = todas.find(y => y.id === id);
      if (!x) throw new Error('No encontré esa reserva.');
      x.comprobante = comprobante; x.monedaPago = moneda || '';
      if (!escribir(K.reservas, todas)) throw new Error('El archivo es muy pesado. Subí una captura de pantalla.');
      return { ok: true };
    },
    async reservas(clave) {
      if (API_URL) return col('reservas');
      return leer(K.reservas, []);
    },
    async cambiarEstado(id, estado, clave) {
      if (API_URL) return api('cambiarEstado', { id, estado, token: await ficha() });
      const todas = leer(K.reservas, []); const x = todas.find(y => y.id === id);
      if (x) { x.estado = estado; escribir(K.reservas, todas); }
      return { ok: true };
    },

    /* Programa: la propuesta que se envía después de la sesión diagnóstica y la inscripción que resulta. */
    // El programa completo vale `precio` (incluye la sesión diagnóstica). El descuento se aplica sobre ese total
    // y después se resta la diagnóstica, que la persona ya pagó.
    planes(config, moneda) {
      const g = config.programa, usd = moneda === 'USD', bruto = usd ? g.precioUsd : g.precio, lista = Number(bruto);
      const diag = (config.servicios || []).find(s => s.id === 'diagnostica') || {}, pagado = Number(usd ? diag.precioUsd : diag.precio) || 0;
      const hay = bruto !== '' && bruto != null && isFinite(lista) && lista > 0;
      return g.planes.map(p => { const rebaja = hay ? lista * p.dto / 100 : 0, total = hay ? Math.max(0, lista - rebaja - pagado) : 0; return { cuotas: p.cuotas, dto: p.dto, lista: hay ? lista : 0, rebaja, pagado: hay ? pagado : 0, total, cuota: total / p.cuotas }; });
    },
    async crearPropuesta(p, clave) {
      if (API_URL) return (await api('crearPropuesta', Object.assign({ token: await ficha() }, p))).propuesta;
      const todas = leer(K.propuestas, []), nueva = Object.assign({ id: nuevoId('P'), creada: new Date().toISOString() }, p);
      todas.push(nueva); escribir(K.propuestas, todas); escribir(K.actual, nueva.id);
      return nueva;
    },
    async propuesta(id) {
      if (API_URL) return id ? (await api('propuesta', { id })).propuesta : null;
      const todas = leer(K.propuestas, []); id = id || leer(K.actual, null);
      return todas.find(x => x.id === id) || null;
    },
    async inscribir(i) {
      if (API_URL) return (await api('inscribir', i)).inscripcion;
      const ins = Object.assign({ id: nuevoId('I'), estado: 'pendiente', creada: new Date().toISOString() }, i);
      const reservas = leer(K.reservas, []), todas = leer(K.inscripciones, []);
      i.sesiones.forEach((inicio, k) => reservas.push({ id: ins.id + '-' + (k + 2), grupo: ins.id, estado: 'pendiente', creada: ins.creada, meet: '', servicioId: 'programa', servicio: 'Programa · sesión ' + (k + 2) + ' de ' + (i.sesiones.length + 1), dur: i.dur, inicio, nombre: i.nombre, email: i.email, tel: i.tel, motivo: '' }));
      todas.push(ins);
      if (!escribir(K.inscripciones, todas) || !escribir(K.reservas, reservas)) throw new Error('El archivo es muy pesado. Subí una captura de pantalla.');
      return ins;
    },
    async inscripciones(clave) {
      if (API_URL) return (await col('inscripciones')).map(x => { try { x.sesiones = JSON.parse(x.sesiones); } catch (e) { x.sesiones = []; } return x; });
      return leer(K.inscripciones, []);
    },
    async aprobarInscripcion(id, clave) {
      if (API_URL) return api('aprobarInscripcion', { id, token: await ficha() });
      const todas = leer(K.inscripciones, []), x = todas.find(y => y.id === id); if (x) x.estado = 'activa';
      const reservas = leer(K.reservas, []); reservas.forEach(r => { if (r.grupo === id && r.estado === 'pendiente') r.estado = 'confirmada'; });
      escribir(K.inscripciones, todas); escribir(K.reservas, reservas);
      return { ok: true };
    },

    /* Ficha de clientes: notas y duración real de las sesiones. */
    async notas(clave) {
      if (API_URL) return col('notas');
      return leer(K.notas, []);
    },
    async guardarNota(n, clave) {
      if (API_URL) { const nueva = { id: nuevoId('N'), creada: new Date().toISOString(), cliente: String(n.cliente || '').toLowerCase(), reservaId: n.reservaId || '', min: Number(n.min) || '', texto: String(n.texto || '').slice(0, 6000) };
        try { await (await sdk()).db.collection('notas').doc(nueva.id).set(nueva); } catch (e) { throw claro(e); } return nueva; }
      const todas = leer(K.notas, []), nueva = Object.assign({ id: nuevoId('N'), creada: new Date().toISOString() }, n);
      todas.push(nueva); if (!escribir(K.notas, todas)) throw new Error('Este navegador no permite guardar.');
      return nueva;
    },
    async borrarNota(id, clave) {
      if (API_URL) { try { await (await sdk()).db.collection('notas').doc(id).delete(); } catch (e) { throw claro(e); } return { ok: true }; }
      escribir(K.notas, leer(K.notas, []).filter(x => x.id !== id)); return { ok: true };
    },
    /* Clave del panel: se crea la primera vez que se entra y se cambia desde el panel. */
    /* Acceso al panel: una sola cuenta (la de Marianela) con la clave que ella elige. La sesión queda abierta en el dispositivo. */
    async sesion() { const { auth } = await sdk(); return new Promise(ok => { const fin = auth.onAuthStateChanged(u => { fin(); ok(!!u && String(u.email).toLowerCase() === DUENIA); }); }); },
    async entrar(clave) { try { await (await sdk()).auth.signInWithEmailAndPassword(DUENIA, clave); } catch (e) { throw claro(e); } },
    async crearClave(nueva) { try { await (await sdk()).auth.createUserWithEmailAndPassword(DUENIA, nueva); } catch (e) { throw claro(e); } },
    async cambiarClave(clave, nueva) { try { await (await sdk()).auth.currentUser.updatePassword(nueva); } catch (e) { throw claro(e); } },
    async salir() { await (await sdk()).auth.signOut(); },

    async guardarContacto(c) {
      if (API_URL) return api('contacto', c);
      const todos = leer(K.contactos, []); todos.push(Object.assign({ fecha: new Date().toISOString() }, c)); escribir(K.contactos, todos);
      return { ok: true };
    },
    async contactos(clave) {
      if (API_URL) return col('contactos');
      return leer(K.contactos, []);
    },
    precio(s) {
      if (s.precio === '' || s.precio == null) return '';
      const n = Number(s.precio); if (!isFinite(n)) return String(s.precio);
      if (n === 0) return 'Sin cargo';
      return dinero(n, s.moneda);
    },
    wa(marca, texto) { return 'https://wa.me/' + marca.whatsapp + (texto ? '?text=' + encodeURIComponent(texto) : ''); }
  };
  window.Datos = Datos;
})();
