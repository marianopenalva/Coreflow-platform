export type RolUsuario = 'ADMIN' | 'ALUMNO' | string;

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
}

export interface LoginResponse {
  access_token: string;
  user: Usuario;
}

export type RegisterResponse =
  | LoginResponse
  | {
      user?: Usuario;
      id?: string;
      nombre?: string;
      email?: string;
      rol?: RolUsuario;
      message?: string;
    };

export interface Actividad {
  id: string;
  titulo: string;
  descripcion?: string;
  fecha_inicio: string;
  plazas_maximas: number;
  creado_por?: string;
  creado_en?: string;
}

export interface Inscripcion {
  id: string;
  actividad_id: string;
  usuario_id: string;
  estado: 'CONFIRMADA' | 'CANCELADA' | string;
  inscrito_en?: string;
  titulo?: string;
  fecha_inicio?: string;
  plazas_maximas?: number;
  nombre?: string;
  email?: string;
  usuario_nombre?: string;
  usuario_email?: string;
}

export interface Actividad {
  id: string;
  titulo: string;
  descripcion?: string;
  fecha_inicio: string;
  plazas_maximas: number;
  inscritos_count?: number;
  creado_por?: string;
  creado_en?: string;
}