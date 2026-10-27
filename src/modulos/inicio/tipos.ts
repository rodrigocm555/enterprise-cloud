export interface UsuarioDemo { id: string; correo: string; nombre: string; rol: 'Administrador'; activo: boolean }
export interface SesionDemo { usuario: UsuarioDemo; iniciadaEn: string }
