const db = require('../config/database');

class ProdutoFornecedorController {
  static async listar(req, res, next) {
    try {
      const idproduto = req.query.produto_idproduto || req.params.produto_id;
      if (!idproduto) {
        return res.status(400).json({ erro: 'ID do produto é obrigatório' });
      }

      const sql = `
        SELECT 
          pf.produto_idproduto,
          pf.fornecedor_idfornecedor,
          pf.preco_fornecedor,
          pf.codigo_sku_fornecedor,
          pf.prazo_entrega_dias,
          f.nome AS fornecedor_nome,
          f.cnpj AS fornecedor_cnpj,
          f.telefone AS fornecedor_telefone
        FROM produto_fornecedor pf
        INNER JOIN fornecedor f ON pf.fornecedor_idfornecedor = f.idfornecedor
        WHERE pf.produto_idproduto = ?
        ORDER BY f.nome ASC
      `;
      const [lista] = await db.query(sql, [idproduto]);
      return res.status(200).json(lista);
    } catch (error) {
      next(error);
    }
  }

  static async vincular(req, res, next) {
    try {
      const {
        produto_idproduto,
        fornecedor_idfornecedor,
        preco_fornecedor,
        codigo_sku_fornecedor,
        prazo_entrega_dias
      } = req.body;

      if (!produto_idproduto || !fornecedor_idfornecedor) {
        return res.status(400).json({
          erro: 'Produto e fornecedor são obrigatórios para realizar o vínculo'
        });
      }

      const sql = `
        INSERT INTO produto_fornecedor (
          produto_idproduto,
          fornecedor_idfornecedor,
          preco_fornecedor,
          codigo_sku_fornecedor,
          prazo_entrega_dias
        ) VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          preco_fornecedor = VALUES(preco_fornecedor),
          codigo_sku_fornecedor = VALUES(codigo_sku_fornecedor),
          prazo_entrega_dias = VALUES(prazo_entrega_dias)
      `;
      await db.query(sql, [
        produto_idproduto,
        fornecedor_idfornecedor,
        preco_fornecedor || 0,
        codigo_sku_fornecedor || '',
        prazo_entrega_dias || 0
      ]);

      return res.status(201).json({ mensagem: 'Fornecedor vinculado com sucesso ao produto' });
    } catch (error) {
      next(error);
    }
  }

  static async desvincular(req, res, next) {
    try {
      const produto_id = req.query.produto_idproduto || req.body.produto_idproduto;
      const fornecedor_id = req.query.fornecedor_idfornecedor || req.body.fornecedor_idfornecedor;

      if (!produto_id || !fornecedor_id) {
        return res.status(400).json({
          erro: 'produto_idproduto e fornecedor_idfornecedor são obrigatórios para desvincular'
        });
      }

      const sql = `
        DELETE FROM produto_fornecedor 
        WHERE produto_idproduto = ? AND fornecedor_idfornecedor = ?
      `;
      const [result] = await db.query(sql, [produto_id, fornecedor_id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ erro: 'Vínculo não encontrado' });
      }

      return res.status(200).json({ mensagem: 'Vínculo removido com sucesso' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ProdutoFornecedorController;
