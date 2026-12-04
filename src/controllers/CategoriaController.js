const db = require('../config/database');

class CategoriaController {
  static async listar(req, res, next) {
    try {
      const [categorias] = await db.query('SELECT * FROM categoria ORDER BY nome ASC');
      return res.status(200).json(categorias);
    } catch (error) {
      next(error);
    }
  }

  static async buscarPorId(req, res, next) {
    try {
      const { id } = req.params;
      const [rows] = await db.query('SELECT * FROM categoria WHERE idcategoria = ?', [id]);
      const categoria = rows[0] || null;

      if (!categoria) {
        return res.status(404).json({ erro: 'Categoria não encontrada' });
      }
      return res.status(200).json(categoria);
    } catch (error) {
      next(error);
    }
  }

  static async criar(req, res, next) {
    try {
      const { nome, descricao } = req.body;
      if (!nome) {
        return res.status(400).json({ erro: 'O nome da categoria é obrigatório' });
      }

      const [result] = await db.query(
        'INSERT INTO categoria (nome, descricao) VALUES (?, ?)',
        [nome, descricao || null]
      );

      return res.status(201).json({
        idcategoria: result.insertId,
        nome,
        descricao
      });
    } catch (error) {
      next(error);
    }
  }

  static async atualizar(req, res, next) {
    try {
      const { id } = req.params;
      const { nome, descricao } = req.body;

      if (!nome) {
        return res.status(400).json({ erro: 'O nome da categoria é obrigatório' });
      }

      const [result] = await db.query(
        'UPDATE categoria SET nome = ?, descricao = ? WHERE idcategoria = ?',
        [nome, descricao || null, id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ erro: 'Categoria não encontrada para atualização' });
      }

      return res.status(200).json({ mensagem: 'Categoria atualizada com sucesso' });
    } catch (error) {
      next(error);
    }
  }

  static async deletar(req, res, next) {
    try {
      const { id } = req.params;
      const [result] = await db.query('DELETE FROM categoria WHERE idcategoria = ?', [id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ erro: 'Categoria não encontrada' });
      }
      return res.status(200).json({ mensagem: 'Categoria excluída com sucesso' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = CategoriaController;
