import axios from 'axios';

/**
 * Verifica a validade do token JWT
 *
 * Faz uma requisição ao endpoint /api/me para validar o token.
 * Se o token for inválido ou expirado, remove-o do localStorage.
 *
 * @param token - Token JWT a ser verificado
 * @returns Dados do usuário se o token for válido, undefined caso contrário
 */
export async function checkToken (token: string | undefined | null) {
  // Retorna undefined se não houver token
  if (!token) {
    return undefined;
  }

  try {
    // Valida o token com o backend
    const { data } = await axios.get('http://localhost:3000/api/me', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
    return data.user;
  } catch (error) {
    // Remove o token inválido do localStorage
    localStorage.removeItem('token')
    return undefined;
  }
}