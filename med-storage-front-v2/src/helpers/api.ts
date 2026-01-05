import axios from 'axios';
import { checkToken } from './auth';
import { toastError } from './toast-messages';

/**
 * Helper para realizar requisições GET autenticadas
 *
 * @param url - URL do endpoint da API
 * @returns Objeto contendo os dados da resposta e informações do usuário
 */
export async function getData (url: string) {
  // Recupera o token de autenticação do localStorage
  const token = localStorage.getItem('token');
	const response: any = {}

  // Valida o token e obtém informações do usuário
  response['user'] = await checkToken(token)

	try {
		// Realiza a requisição GET com o token no header
		const { data } = await axios.get(url, {
			headers: {
				Authorization: `Bearer ${token}`
			}
		});

    response['data'] = data;
		return response;
	} catch (error: any) {
		// Exibe mensagens de erro para o usuário
		const messages = error.response.data.message;

		if (Array.isArray(messages)) {
			for (let message of messages) {
				toastError(message);
			}
		} else {
			toastError(messages);
		}
	}
}

/**
 * Helper para realizar requisições PATCH autenticadas (atualização parcial)
 *
 * @param url - URL do endpoint da API
 * @param data - Dados a serem atualizados
 * @returns Objeto contendo os dados da resposta e informações do usuário
 */
export async function updateData(url: string, data: any) {
	// Recupera o token de autenticação do localStorage
	const token = localStorage.getItem('token');
	const response: any = {}

	// Valida o token e obtém informações do usuário
	response['user'] = await checkToken(token)

	try {
		// Realiza a requisição PATCH com os dados e token
		const { data: responseData } = await axios.patch(url, data, {
			headers: {
				Authorization: `Bearer ${token}`
			}
		});

		response['data'] = responseData;
		return response;
	} catch (error: any) {
		// Exibe mensagens de erro para o usuário
		const messages = error.response.data.message;

		if (Array.isArray(messages)) {
			for (let message of messages) {
				toastError(message);
			}
		} else {
			toastError(messages);
		}
	}
}