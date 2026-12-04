const db = require('../config/database');
const bcrypt = require('bcryptjs');

class UsuarioController {
  static async listar(req, res, next) {
    try {
      const { busca, cargo } = req.query;

      let sql = 'SELECT idusuario, nome_usuario, cargo, login FROM usuario WHERE 1=1';
      const params = [];

      if (busca) {
        sql += ' AND (nome_usuario LIKE ? OR login LIKE ?)';
        params.push(`%${busca}%`, `%${busca}%`);
      }

      if (cargo) {
        sql += ' AND cargo = ?';
        params.push(cargo);
      }

      sql += ' ORDER BY nome_usuario ASC';

      const [usuarios] = await db.query(sql, params);
      return res.status(200).json(usuarios);
    } catch (error) {
      next(error);
    }
  }

  static async buscarPorId(req, res, next) {
    try {
      const { id } = req.params;
      const [rows] = await db.query(
        'SELECT idusuario, nome_usuario, cargo, login FROM usuario WHERE idusuario = ?',
        [id]
      );
      const usuario = rows[0] || null;

      if (!usuario) {
        return res.status(404).json({ erro: 'Usuário não encontrado' });
      }
      return res.status(200).json(usuario);
    } catch (error) {
      next(error);
    }
  }

  static async criar(req, res, next) {
    try {
      const { nome_usuario, cargo, login, senha } = req.body;

      if (!nome_usuario || !cargo || !login || !senha) {
        return res.status(400).json({
          erro: 'Nome, cargo, login e senha são campos obrigatórios'
        });
      }

      const saltRounds = 10;
      const senhaHash = await bcrypt.hash(senha, saltRounds);

      const [result] = await db.query(
        'INSERT INTO usuario (nome_usuario, cargo, login, senha) VALUES (?, ?, ?, ?)',
        [nome_usuario, cargo, login, senhaHash]
      );

      return res.status(201).json({
        idusuario: result.insertId,
        nome_usuario,
        cargo,
        login,
        mensagem: 'Usuário cadastrado com sucesso'
      });
    } catch (error) {
      next(error);
    }
  }

  static async atualizar(req, res, next) {
    try {
      const { id } = req.params;
      const { nome_usuario, cargo, login, senha } = req.body;

      if (!nome_usuario || !cargo || !login) {
        return res.status(400).json({
          erro: 'Nome, cargo e login são campos obrigatórios'
        });
      }

      let result;
      if (senha && senha.trim() !== '') {
        const saltRounds = 10;
        const senhaHash = await bcrypt.hash(senha, saltRounds);

        [result] = await db.query(
          'UPDATE usuario SET nome_usuario = ?, cargo = ?, login = ?, senha = ? WHERE idusuario = ?',
          [nome_usuario, cargo, login, senhaHash, id]
        );
      } else {
        [result] = await db.query(
          'UPDATE usuario SET nome_usuario = ?, cargo = ?, login = ? WHERE idusuario = ?',
          [nome_usuario, cargo, login, id]
        );
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ erro: 'Usuário não encontrado para atualização' });
      }

      return res.status(200).json({ mensagem: 'Usuário atualizado com sucesso' });
    } catch (error) {
      next(error);
    }
  }

  static async deletar(req, res, next) {
    try {
      const { id } = req.params;
      const [result] = await db.query('DELETE FROM usuario WHERE idusuario = ?', [id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ erro: 'Usuário não encontrado' });
      }
      return res.status(200).json({ mensagem: 'Usuário excluído com sucesso' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = UsuarioController;
