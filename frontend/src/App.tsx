import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  apiFetch,
  clearSession,
  getSavedUser,
  getToken,
  setSession,
} from './services/api';
import type {
  Actividad,
  Inscripcion,
  LoginResponse,
  RegisterResponse,
  Usuario,
} from './types';

type Pagina =
  | 'acceso'
  | 'actividades'
  | 'mis-inscripciones'
  | 'nueva-actividad'
  | 'inscripciones'
  | 'usuarios'
  | 'chistes';

const CHISTES_PROGRAMACION = [
  'Un programador va al supermercado y su pareja le dice: "Compra un litro de leche, y si hay huevos, trae seis". Volvió con seis litros de leche.',
  'Programar es negociar con una máquina que te odia, usando un idioma que nadie entiende del todo, para resolver un problema que ayer no existía.',
  'El código legado no se borra: se rodea de cinta americana, se le pone un `// TODO: arreglar bien` y se reza para que no cobre vida propia.',
  'Nada humilla más el ego que pasarte tres horas peleando con un motor de arquitectura compleja y descubrir que el fallo era un espacio invisible.',
  'La documentación es esa carta de amor que te escribes a ti mismo desde el pasado sabiendo que en el futuro te va a dar igual.',
  'Hacer un despliegue un viernes por la tarde es como apostar a la ruleta con el historial de cambios de todo el equipo.',
  'A veces el mayor bug del sistema no está en el servidor ni en la base de datos, sino en el que está tecleando a las dos de la mañana con tres cafés de más.',
];

function evaluarPassword(pwd: string) {
  if (!pwd) {
    return {
      score: 0,
      width: '0%',
      color: '#94a3b8',
      etiqueta: 'Vacía',
      frase: 'Escribe una contraseña.',
    };
  }

  let puntos = 0;
  if (pwd.length >= 6) puntos++;
  if (pwd.length >= 10) puntos++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) puntos++;
  if (/\d/.test(pwd)) puntos++;
  if (/[^A-Za-z0-9]/.test(pwd)) puntos++;

  const nivel = Math.min(4, Math.max(1, Math.ceil((puntos / 5) * 4)));

  if (nivel === 1) {
    return {
      score: 1,
      width: '25%',
      color: '#ef4444',
      etiqueta: 'Frágil como un `any`',
      frase: 'Un script de 5 líneas en Python se ríe de esto mientras desayuna.',
    };
  }
  if (nivel === 2) {
    return {
      score: 2,
      width: '50%',
      color: '#f59e0b',
      etiqueta: 'Pasable',
      frase: 'Aguanta un rato, pero dale algo de salero, mayúsculas o mala leche.',
    };
  }
  if (nivel === 3) {
    return {
      score: 3,
      width: '75%',
      color: '#007aff',
      etiqueta: 'Robusta',
      frase: 'Ya empieza a tener músculo: el atacante se va a tener que tomar un café.',
    };
  }
  return {
    score: 4,
    width: '100%',
    color: '#16a34a',
    etiqueta: 'Nivel búnker',
    frase: '¡Menuda fortaleza impenetrable!',
  };
}

export default function App() {
  const [user, setUser] = useState<Usuario | null>(() => getSavedUser<Usuario>());
  const [token, setToken] = useState<string | null>(() => getToken());

  const rolNormalizado = String(user?.rol ?? '').trim().toUpperCase();
  const esAdmin = rolNormalizado === 'ADMIN';
  const esAlumno = rolNormalizado === 'ALUMNO';
  const haySesion = Boolean(user && token);

  // Página activa
  const [pagina, setPagina] = useState<Pagina>(() => {
    const u = getSavedUser<Usuario>();
    const t = getToken();
    if (!u || !t) return 'acceso';
    return 'actividades';
  });

  // Modo auth: 'login' | 'register'
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Chiste actual
  const [chisteIdx, setChisteIdx] = useState(() =>
    Math.floor(Math.random() * CHISTES_PROGRAMACION.length),
  );

  // Estado de login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Estado de registro (siempre ALUMNO por defecto)
  const [regNombre, setRegNombre] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);

  // Datos principales
  const [actividades, setActividades] = useState<Actividad[]>([]);
  const [misInscripciones, setMisInscripciones] = useState<Inscripcion[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [loadingData, setLoadingData] = useState(false);

  // Gestión de inscripciones para ADMIN
  const [actividadGestionId, setActividadGestionId] = useState<string>('');
  const [inscripcionesActividad, setInscripcionesActividad] = useState<Inscripcion[]>([]);
  const [loadingGestion, setLoadingGestion] = useState(false);

  // Gestión de usuarios / roles para ADMIN
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [filtroUsuario, setFiltroUsuario] = useState('');
  const [rolFiltro, setRolFiltro] = useState<'TODOS' | 'ADMIN' | 'ALUMNO'>('TODOS');
  const [loadingUsuarios, setLoadingUsuarios] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);

  // Formulario crear actividad (ADMIN)
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fechaInicio, setFechaInicio] = useState('2026-12-22T10:00');
  const [plazasMaximas, setPlazasMaximas] = useState(15);
  const [creatingAct, setCreatingAct] = useState(false);

  // Mensajes de feedback
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const medidorPwd = useMemo(() => evaluarPassword(regPassword), [regPassword]);

  const paginasDisponibles = useMemo<{ id: Pagina; label: string }[]>(() => {
    if (!haySesion) {
      return [
        { id: 'acceso', label: 'Acceso' },
        { id: 'actividades', label: 'Actividades' },
        { id: 'chistes', label: 'Café y bugs' },
      ];
    }
    if (esAdmin) {
      return [
        { id: 'actividades', label: 'Actividades' },
        { id: 'nueva-actividad', label: 'Nueva actividad' },
        { id: 'inscripciones', label: 'Inscripciones' },
        { id: 'usuarios', label: 'Usuarios y roles' },
        { id: 'chistes', label: 'Café y bugs' },
      ];
    }
    return [
      { id: 'actividades', label: 'Actividades' },
      { id: 'mis-inscripciones', label: 'Mis inscripciones' },
      { id: 'chistes', label: 'Café y bugs' },
    ];
  }, [haySesion, esAdmin]);

  useEffect(() => {
    if (!paginasDisponibles.some((p) => p.id === pagina)) {
      setPagina(paginasDisponibles[0]?.id ?? 'acceso');
    }
  }, [paginasDisponibles, pagina]);

  function siguienteChiste() {
    setChisteIdx((prev) => (prev + 1) % CHISTES_PROGRAMACION.length);
  }

  const actividadesFiltradas = actividades.filter((act) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    return (
      act.titulo.toLowerCase().includes(q) ||
      (act.descripcion || '').toLowerCase().includes(q)
    );
  });

  const usuariosFiltrados = usuarios.filter((u) => {
    const uRol = String(u.rol ?? '').trim().toUpperCase();
    if (rolFiltro !== 'TODOS' && uRol !== rolFiltro) return false;
    const q = filtroUsuario.trim().toLowerCase();
    if (!q) return true;
    return (
      u.nombre.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      uRol.toLowerCase().includes(q)
    );
  });

  async function cargarInscripcionesActividad(actId: string, showSpinner = true) {
    if (!actId) {
      setInscripcionesActividad([]);
      return;
    }
    if (showSpinner) setLoadingGestion(true);
    try {
      const lista = await apiFetch<Inscripcion[]>(`/inscripciones/actividad/${actId}`);
      setInscripcionesActividad(lista);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al cargar inscripciones de la actividad');
    } finally {
      if (showSpinner) setLoadingGestion(false);
    }
  }

  async function cargarUsuariosAdmin(showSpinner = true) {
    if (showSpinner) setLoadingUsuarios(true);
    try {
      const lista = await apiFetch<Usuario[]>('/usuarios');
      setUsuarios(lista);
    } catch (err: any) {
      setUsuarios([]);
      setErrorMsg(err?.message || 'No se pudo cargar la lista de usuarios');
    } finally {
      if (showSpinner) setLoadingUsuarios(false);
    }
  }

  async function cargarDatos(currentUser: Usuario | null, currentToken: string | null) {
    setLoadingData(true);
    setErrorMsg(null);
    try {
      const listaActividades = await apiFetch<Actividad[]>('/actividades');
      setActividades(listaActividades);

      const rolActual = String(currentUser?.rol ?? '').trim().toUpperCase();

      if (currentToken && rolActual === 'ALUMNO') {
        const listaInscripciones = await apiFetch<Inscripcion[]>('/inscripciones/mias');
        setMisInscripciones(listaInscripciones);
        setInscripcionesActividad([]);
        setUsuarios([]);
      } else if (currentToken && rolActual === 'ADMIN') {
        setMisInscripciones([]);
        const seleccionada =
          actividadGestionId && listaActividades.some((a) => a.id === actividadGestionId)
            ? actividadGestionId
            : listaActividades[0]?.id || '';
        setActividadGestionId(seleccionada);
        await Promise.all([
          seleccionada
            ? cargarInscripcionesActividad(seleccionada, false)
            : Promise.resolve(setInscripcionesActividad([])),
          cargarUsuariosAdmin(false),
        ]);
      } else {
        setMisInscripciones([]);
        setInscripcionesActividad([]);
        setUsuarios([]);
      }
    } catch (err: any) {
      if (!getToken()) {
        setToken(null);
        setUser(null);
      }
      setErrorMsg(err?.message || 'Error al cargar los datos');
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    void cargarDatos(user, token);
  }, [user, token]);

  async function handleSeleccionActividadGestion(nuevoId: string) {
    setActividadGestionId(nuevoId);
    setErrorMsg(null);
    await cargarInscripcionesActividad(nuevoId, true);
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiFetch<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(res.access_token, res.user);
      setToken(res.access_token);
      setUser(res.user);
      setPagina('actividades');
      setSuccessMsg(`Sesión iniciada como ${res.user.nombre} (${res.user.rol})`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Credenciales incorrectas');
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setRegisterLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiFetch<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          nombre: regNombre.trim(),
          email: regEmail.trim(),
          password: regPassword,
          rol: 'ALUMNO',
        }),
      });

      if ('access_token' in res && res.access_token && res.user) {
        setSession(res.access_token, res.user);
        setToken(res.access_token);
        setUser(res.user);
        setRegNombre('');
        setRegEmail('');
        setRegPassword('');
        setPagina('actividades');
        setSuccessMsg(`Cuenta de alumno creada y sesión iniciada como ${res.user.nombre}`);
      } else {
        const creadoEmail = regEmail.trim();
        setEmail(creadoEmail);
        setPassword('');
        setRegNombre('');
        setRegEmail('');
        setRegPassword('');
        setAuthMode('login');
        setSuccessMsg('Cuenta de alumno registrada correctamente. Ya puedes iniciar sesión.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo completar el registro');
    } finally {
      setRegisterLoading(false);
    }
  }

  function handleLogout() {
    clearSession();
    setToken(null);
    setUser(null);
    setMisInscripciones([]);
    setInscripcionesActividad([]);
    setUsuarios([]);
    setPagina('acceso');
    setSuccessMsg('Sesión cerrada');
    setErrorMsg(null);
  }

  async function handleCrearActividad(e: FormEvent) {
    e.preventDefault();
    setCreatingAct(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const fechaIso = new Date(fechaInicio).toISOString();
      const creada = await apiFetch<Actividad>('/actividades', {
        method: 'POST',
        body: JSON.stringify({
          titulo,
          descripcion,
          fecha_inicio: fechaIso,
          plazas_maximas: Number(plazasMaximas),
        }),
      });
      setTitulo('');
      setDescripcion('');
      if (creada?.id) {
        setActividadGestionId(creada.id);
      }
      setSuccessMsg('Actividad creada correctamente');
      await cargarDatos(user, token);
      setPagina('actividades');
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo crear la actividad');
    } finally {
      setCreatingAct(false);
    }
  }

  async function handleBorrarActividad(actividad: Actividad) {
    const ok = window.confirm(
      `¿Seguro que quieres borrar la actividad "${actividad.titulo}"? Se eliminarán también sus inscripciones.`,
    );
    if (!ok) return;

    setBusyId(actividad.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/actividades/${actividad.id}`, {
        method: 'DELETE',
      });
      if (actividadGestionId === actividad.id) {
        setActividadGestionId('');
      }
      setSuccessMsg(`Actividad "${actividad.titulo}" eliminada`);
      await cargarDatos(user, token);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo borrar la actividad');
    } finally {
      setBusyId(null);
    }
  }

  async function handleInscribirse(actividadId: string) {
    setBusyId(actividadId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch<Inscripcion>('/inscripciones', {
        method: 'POST',
        body: JSON.stringify({ actividad_id: actividadId }),
      });
      setSuccessMsg('Inscripción confirmada');
      await cargarDatos(user, token);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo completar la inscripción');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancelarInscripcion(inscripcionId: string, porAdmin = false) {
    setBusyId(inscripcionId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/inscripciones/${inscripcionId}`, {
        method: 'DELETE',
      });
      setSuccessMsg(
        porAdmin ? 'Inscripción eliminada por administración' : 'Inscripción cancelada',
      );
      await cargarDatos(user, token);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo cancelar la inscripción');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCambiarRol(usuarioObjetivo: Usuario, nuevoRol: 'ADMIN' | 'ALUMNO') {
    const accionTexto =
      nuevoRol === 'ADMIN'
        ? `hacer administrador (ADMIN) a ${usuarioObjetivo.nombre}`
        : `cambiar a ALUMNO a ${usuarioObjetivo.nombre}`;
    if (!window.confirm(`¿Confirmas ${accionTexto}?`)) return;

    setBusyId(usuarioObjetivo.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const actualizado = await apiFetch<Usuario>(`/usuarios/${usuarioObjetivo.id}/rol`, {
        method: 'PATCH',
        body: JSON.stringify({ rol: nuevoRol }),
      });
      setSuccessMsg(`Rol de ${actualizado.nombre} actualizado a ${actualizado.rol}`);
      await cargarUsuariosAdmin(false);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo actualizar el rol');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="ios-shell">
      <header className="ios-header">
        <div className="ios-title-group">
          <span className="ios-eyebrow">Campus · DAW TFG</span>
          <h1>Plataforma Alumno / Profesor</h1>
        </div>

        {haySesion && user && (
          <div className="ios-actions">
            <span className="ios-pill">
              {user.nombre} · {user.rol}
            </span>
            <button type="button" className="ios-btn ios-btn-secondary" onClick={handleLogout}>
              Cerrar sesión
            </button>
          </div>
        )}
      </header>

      <nav className="ios-tabs" aria-label="Páginas de la aplicación">
        {paginasDisponibles.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`ios-tab ${pagina === p.id ? 'is-active' : ''}`}
            onClick={() => {
              setPagina(p.id);
              setErrorMsg(null);
            }}
          >
            {p.label}
          </button>
        ))}
      </nav>

      {errorMsg && (
        <div role="alert" className="ios-banner ios-banner-error">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div role="status" className="ios-banner ios-banner-success">
          {successMsg}
        </div>
      )}

      {pagina === 'acceso' && !haySesion && (
        <section className="ios-glass">
          <div className="ios-tabs" role="tablist" aria-label="Acceso a la plataforma">
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              className={`ios-tab ${authMode === 'login' ? 'is-active' : ''}`}
              onClick={() => {
                setAuthMode('login');
                setErrorMsg(null);
              }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'register'}
              className={`ios-tab ${authMode === 'register' ? 'is-active' : ''}`}
              onClick={() => {
                setAuthMode('register');
                setErrorMsg(null);
              }}
            >
              Crear cuenta
            </button>
          </div>

          {authMode === 'login' ? (
            <>
              <h2 className="ios-section-title">Iniciar sesión</h2>
              <form onSubmit={handleLogin} className="ios-form">
                <label className="ios-field">
                  Email
                  <input
                    type="email"
                    className="ios-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    required
                  />
                </label>
                <label className="ios-field">
                  Contraseña
                  <input
                    type="password"
                    className="ios-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </label>
                <div>
                  <button type="submit" className="ios-btn ios-btn-primary" disabled={loginLoading}>
                    {loginLoading ? 'Entrando...' : 'Entrar'}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <h2 className="ios-section-title">
                <span>Registro de usuario</span>
                <span className="ios-role-badge">ALUMNO</span>
              </h2>
              <p className="ios-item-desc" style={{ marginBottom: '0.9rem' }}>
                Te estás registrando como un <strong>perfil alumno</strong> de forma predeterminada.
              </p>
              <form onSubmit={handleRegister} className="ios-form">
                <label className="ios-field">
                  Nombre completo
                  <input
                    type="text"
                    className="ios-input"
                    value={regNombre}
                    onChange={(e) => setRegNombre(e.target.value)}
                    placeholder="Ej. Lucía Pérez"
                    required
                  />
                </label>
                <label className="ios-field">
                  Email
                  <input
                    type="email"
                    className="ios-input"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="lucia@ejemplo.com"
                    required
                  />
                </label>
                <label className="ios-field">
                  Contraseña
                  <input
                    type="password"
                    className="ios-input"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Contraseña"
                    required
                  />
                  <div className="pwd-meter" aria-live="polite">
                    <div className="pwd-track">
                      <div
                        className="pwd-fill"
                        style={{
                          width: medidorPwd.width,
                          backgroundColor: medidorPwd.color,
                        }}
                      />
                    </div>
                    <div className="pwd-caption">
                      <strong style={{ color: medidorPwd.color }}>{medidorPwd.etiqueta}</strong>
                      <span className="pwd-joke">{medidorPwd.frase}</span>
                    </div>
                  </div>
                </label>
                <div>
                  <button
                    type="submit"
                    className="ios-btn ios-btn-primary"
                    disabled={registerLoading}
                  >
                    {registerLoading ? 'Creando cuenta de alumno...' : 'Registrarme como alumno'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      )}

      {pagina === 'actividades' && (
        <section className="ios-glass">
          <h2 className="ios-section-title">
            <span>Actividades disponibles</span>
            <span className="ios-pill">{actividadesFiltradas.length}</span>
          </h2>

          <div className="ios-toolbar">
            <input
              type="search"
              className="ios-input"
              style={{ maxWidth: 360 }}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar actividad por título o descripción..."
            />
            {busqueda && (
              <button
                type="button"
                className="ios-btn ios-btn-secondary"
                onClick={() => setBusqueda('')}
              >
                Limpiar
              </button>
            )}
          </div>

          {loadingData ? (
            <p className="ios-empty">Cargando actividades...</p>
          ) : actividadesFiltradas.length === 0 ? (
            <p className="ios-empty">
              {busqueda
                ? 'No hay actividades que coincidan con tu búsqueda.'
                : 'No hay actividades registradas.'}
            </p>
          ) : (
            <ul className="ios-list">
              {actividadesFiltradas.map((act) => {
                const plazasInfo =
                  typeof act.inscritos_count === 'number'
                    ? `Inscritos: ${act.inscritos_count}/${act.plazas_maximas}`
                    : `Plazas máx.: ${act.plazas_maximas}`;

                return (
                  <li key={act.id} className="ios-item">
                    <div>
                      <h3 className="ios-item-title">{act.titulo}</h3>
                      {act.descripcion && <p className="ios-item-desc">{act.descripcion}</p>}
                      <small className="ios-item-meta">
                        Inicio: {new Date(act.fecha_inicio).toLocaleString()} · {plazasInfo}
                      </small>
                    </div>

                    <div className="ios-actions">
                      {esAlumno && (
                        <button
                          type="button"
                          className="ios-btn ios-btn-primary"
                          disabled={busyId === act.id}
                          onClick={() => void handleInscribirse(act.id)}
                        >
                          {busyId === act.id ? 'Inscribiendo...' : 'Inscribirme'}
                        </button>
                      )}

                      {esAdmin && (
                        <button
                          type="button"
                          className="ios-btn ios-btn-danger"
                          disabled={busyId === act.id}
                          onClick={() => void handleBorrarActividad(act)}
                        >
                          {busyId === act.id ? 'Borrando...' : 'Borrar actividad'}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {pagina === 'mis-inscripciones' && esAlumno && (
        <section className="ios-glass">
          <h2 className="ios-section-title">
            <span>Mis inscripciones</span>
            <span className="ios-pill">{misInscripciones.length}</span>
          </h2>
          {misInscripciones.length === 0 ? (
            <p className="ios-empty">Todavía no tienes inscripciones.</p>
          ) : (
            <ul className="ios-list">
              {misInscripciones.map((ins) => (
                <li key={ins.id} className="ios-item">
                  <div>
                    <strong>{ins.titulo || ins.actividad_id}</strong>{' '}
                    <span className="ios-status-pill">{ins.estado}</span>
                  </div>
                  <button
                    type="button"
                    className="ios-btn ios-btn-secondary"
                    disabled={busyId === ins.id}
                    onClick={() => void handleCancelarInscripcion(ins.id, false)}
                  >
                    {busyId === ins.id ? 'Cancelando...' : 'Cancelar inscripción'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {pagina === 'nueva-actividad' && esAdmin && (
        <section className="ios-glass">
          <h2 className="ios-section-title">
            <span>Nueva actividad</span>
            <span className="ios-role-badge">ADMIN</span>
          </h2>
          <form onSubmit={handleCrearActividad} className="ios-form">
            <label className="ios-field">
              Título
              <input
                type="text"
                className="ios-input"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej. Taller de Git"
                required
              />
            </label>
            <label className="ios-field">
              Descripción
              <input
                type="text"
                className="ios-input"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Descripción breve"
              />
            </label>
            <label className="ios-field">
              Fecha y hora de inicio
              <input
                type="datetime-local"
                className="ios-input"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                required
              />
            </label>
            <label className="ios-field">
              Plazas máximas
              <input
                type="number"
                min={1}
                className="ios-input"
                value={plazasMaximas}
                onChange={(e) => setPlazasMaximas(Number(e.target.value))}
                required
              />
            </label>
            <div>
              <button type="submit" className="ios-btn ios-btn-primary" disabled={creatingAct}>
                {creatingAct ? 'Creando...' : 'Crear actividad'}
              </button>
            </div>
          </form>
        </section>
      )}

      {pagina === 'inscripciones' && esAdmin && (
        <section className="ios-glass">
          <h2 className="ios-section-title">
            <span>Gestión de inscripciones</span>
            <span className="ios-pill">{inscripcionesActividad.length}</span>
          </h2>

          {actividades.length === 0 ? (
            <p className="ios-empty">Crea una actividad primero para gestionar sus inscripciones.</p>
          ) : (
            <>
              <label className="ios-field" style={{ maxWidth: 480, marginBottom: '1rem' }}>
                Selecciona una actividad
                <select
                  className="ios-input"
                  value={actividadGestionId}
                  onChange={(e) => void handleSeleccionActividadGestion(e.target.value)}
                >
                  {actividades.map((act) => (
                    <option key={act.id} value={act.id}>
                      {act.titulo} ({act.plazas_maximas} plazas)
                    </option>
                  ))}
                </select>
              </label>

              {loadingGestion ? (
                <p className="ios-empty">Cargando inscripciones de la actividad...</p>
              ) : inscripcionesActividad.length === 0 ? (
                <p className="ios-empty">No hay alumnos inscritos en esta actividad.</p>
              ) : (
                <ul className="ios-list">
                  {inscripcionesActividad.map((ins) => {
                    const alumnoLabel =
                      ins.usuario_nombre ||
                      ins.nombre ||
                      ins.usuario_email ||
                      ins.email ||
                      ins.usuario_id;
                    const alumnoSub =
                      ins.usuario_email || ins.email || `ID usuario: ${ins.usuario_id}`;

                    return (
                      <li key={ins.id} className="ios-item">
                        <div>
                          <h3 className="ios-item-title">{alumnoLabel}</h3>
                          <small className="ios-item-meta">
                            {alumnoSub} · Estado: {ins.estado}
                          </small>
                        </div>
                        <button
                          type="button"
                          className="ios-btn ios-btn-secondary"
                          disabled={busyId === ins.id}
                          onClick={() => void handleCancelarInscripcion(ins.id, true)}
                        >
                          {busyId === ins.id ? 'Eliminando...' : 'Retirar inscripción'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </section>
      )}

      {pagina === 'usuarios' && esAdmin && user && (
        <section className="ios-glass">
          <h2 className="ios-section-title">
            <span>Administradores y roles</span>
            <span className="ios-pill">{usuariosFiltrados.length}</span>
          </h2>

          <div className="ios-toolbar">
            <input
              type="search"
              className="ios-input"
              style={{ maxWidth: 320 }}
              value={filtroUsuario}
              onChange={(e) => setFiltroUsuario(e.target.value)}
              placeholder="Buscar usuario por nombre o email..."
            />
            <div className="ios-actions">
              {(['TODOS', 'ALUMNO', 'ADMIN'] as const).map((rolBtn) => (
                <button
                  key={rolBtn}
                  type="button"
                  className={`ios-tab ${rolFiltro === rolBtn ? 'is-active' : ''}`}
                  onClick={() => setRolFiltro(rolBtn)}
                >
                  {rolBtn === 'TODOS' ? 'Todos' : rolBtn}
                </button>
              ))}
            </div>
          </div>

          {loadingUsuarios ? (
            <p className="ios-empty">Cargando usuarios...</p>
          ) : usuariosFiltrados.length === 0 ? (
            <p className="ios-empty">No hay usuarios para mostrar.</p>
          ) : (
            <ul className="ios-list">
              {usuariosFiltrados.map((u) => {
                const esElMismo = u.id === user.id;
                const rolActual = String(u.rol ?? '').trim().toUpperCase();
                const objetivoRol = rolActual === 'ADMIN' ? 'ALUMNO' : 'ADMIN';

                return (
                  <li key={u.id} className="ios-item">
                    <div>
                      <h3 className="ios-item-title">
                        {u.nombre}{' '}
                        <span className="ios-role-badge" style={{ marginLeft: '0.35rem' }}>
                          {rolActual}
                        </span>
                      </h3>
                      <small className="ios-item-meta">{u.email}</small>
                    </div>

                    <div className="ios-actions">
                      <button
                        type="button"
                        className={
                          objetivoRol === 'ADMIN'
                            ? 'ios-btn ios-btn-primary'
                            : 'ios-btn ios-btn-secondary'
                        }
                        disabled={busyId === u.id || esElMismo}
                        onClick={() => void handleCambiarRol(u, objetivoRol)}
                      >
                        {busyId === u.id
                          ? 'Actualizando...'
                          : esElMismo
                            ? 'Tu sesión actual'
                            : objetivoRol === 'ADMIN'
                              ? 'Hacer ADMIN'
                              : 'Pasar a ALUMNO'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {pagina === 'chistes' && (
        <section className="ios-glass">
          <h2 className="ios-section-title">
            <span>Pausa de café y bugs</span>
            <span className="ios-pill">#{chisteIdx + 1}</span>
          </h2>
          <div className="joke-box">
            <p className="joke-text">{CHISTES_PROGRAMACION[chisteIdx]}</p>
            <button type="button" className="ios-btn ios-btn-secondary" onClick={siguienteChiste}>
              Otro chiste
            </button>
          </div>
        </section>
      )}
    </main>
  );
}