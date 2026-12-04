const db = require('../config/database');
const bcrypt = require('bcryptjs');

class AuthController {
  static async login(req, res, next) {
    try {
      const { login, senha } = req.body;

      if (!login || !senha) {
        return res.status(400).json({ erro: 'Login e senha são obrigatórios' });
      }

      const [rows] = await db.query('SELECT * FROM usuario WHERE login = ?', [login]);
      const usuario = rows[0] || null;

      if (!usuario) {
        return res.status(401).json({ erro: 'Usuário ou senha inválidos' });
      }

      let senhaValida = false;
      if (usuario.senha && (usuario.senha.startsWith('$2a$') || usuario.senha.startsWith('$2b$'))) {
        senhaValida = await bcrypt.compare(senha, usuario.senha);
      } else {
        // Fallback de compatibilidade para senhas legadas em texto puro
        senhaValida = senha === usuario.senha;
      }

      if (!senhaValida) {
        return res.status(401).json({ erro: 'Usuário ou senha inválidos' });
      }

      return res.status(200).json({
        idusuario: usuario.idusuario,
        nome_usuario: usuario.nome_usuario,
        cargo: usuario.cargo,
        login: usuario.login
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;
