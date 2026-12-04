const db = require('../config/database');

class ProdutoController {
  static async listar(req, res, next) {
    try {
      const { busca, categoria_id } = req.query;

      let sql = `
        SELECT 
          p.idproduto,
          p.categoria_idcategoria,
          c.nome AS categoria_nome,
          p.nome,
          p.quantidade_estoque,
          p.unidade_medida,
          p.estoque_minimo,
          p.preco_custo,
          DATE_FORMAT(p.data_validade, '%Y-%m-%d') AS data_validade
        FROM produto p
        INNER JOIN categoria c ON p.categoria_idcategoria = c.idcategoria
        WHERE 1=1
      `;
      const params = [];

      if (busca) {
        sql += ' AND p.nome LIKE ?';
        params.push(`%${busca}%`);
      }

      if (categoria_id) {
        sql += ' AND p.categoria_idcategoria = ?';
        params.push(categoria_id);
      }

      sql += ' ORDER BY p.nome ASC';

      const [produtos] = await db.query(sql, params);
      return res.status(200).json(produtos);
    } catch (error) {
      next(error);
    }
  }

  static async buscarPorId(req, res, next) {
    try {
      const { id } = req.params;
      const sql = `
        SELECT 
          p.idproduto,
          p.categoria_idcategoria,
          c.nome AS categoria_nome,
          p.nome,
          p.quantidade_estoque,
          p.unidade_medida,
          p.estoque_minimo,
          p.preco_custo,
          DATE_FORMAT(p.data_validade, '%Y-%m-%d') AS data_validade
        FROM produto p
        INNER JOIN categoria c ON p.categoria_idcategoria = c.idcategoria
        WHERE p.idproduto = ?
      `;
      const [rows] = await db.query(sql, [id]);
      const produto = rows[0] || null;

      if (!produto) {
        return res.status(404).json({ erro: 'Produto não encontrado' });
      }
      return res.status(200).json(produto);
    } catch (error) {
      next(error);
    }
  }

  static async criar(req, res, next) {
    try {
      const {
        categoria_idcategoria,
        nome,
        quantidade_estoque,
        unidade_medida,
        estoque_minimo,
        preco_custo,
        data_validade
      } = req.body;

      if (!nome || !categoria_idcategoria || !unidade_medida) {
        return res.status(400).json({
          erro: 'Nome, categoria e unidade de medida são campos obrigatórios'
        });
      }

      const sql = `
        INSERT INTO produto (
          categoria_idcategoria,
          nome,
          quantidade_estoque,
          unidade_medida,
          estoque_minimo,
          preco_custo,
          data_validade
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      const [result] = await db.query(sql, [
        categoria_idcategoria,
        nome,
        quantidade_estoque || 0,
        unidade_medida,
        estoque_minimo || 0,
        preco_custo || 0,
        data_validade || null
      ]);

      return res.status(201).json({
        idproduto: result.insertId,
        mensagem: 'Produto cadastrado com sucesso'
      });
    } catch (error) {
      next(error);
    }
  }

  static async atualizar(req, res, next) {
    try {
      const { id } = req.params;
      const {
        categoria_idcategoria,
        nome,
        quantidade_estoque,
        unidade_medida,
        estoque_minimo,
        preco_custo,
        data_validade
      } = req.body;

      if (!nome || !categoria_idcategoria || !unidade_medida) {
        return res.status(400).json({
          erro: 'Nome, categoria e unidade de medida são campos obrigatórios'
        });
      }

      const sql = `
        UPDATE produto SET
          categoria_idcategoria = ?,
          nome = ?,
          quantidade_estoque = ?,
          unidade_medida = ?,
          estoque_minimo = ?,
          preco_custo = ?,
          data_validade = ?
        WHERE idproduto = ?
      `;
      const [result] = await db.query(sql, [
        categoria_idcategoria,
        nome,
        quantidade_estoque,
        unidade_medida,
        estoque_minimo,
        preco_custo,
        data_validade || null,
        id
      ]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ erro: 'Produto não encontrado para atualização' });
      }

      return res.status(200).json({ mensagem: 'Produto atualizado com sucesso' });
    } catch (error) {
      next(error);
    }
  }

  static async deletar(req, res, next) {
    try {
      const { id } = req.params;
      const [result] = await db.query('DELETE FROM produto WHERE idproduto = ?', [id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ erro: 'Produto não encontrado' });
      }
      return res.status(200).json({ mensagem: 'Produto excluído com sucesso' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ProdutoController;
