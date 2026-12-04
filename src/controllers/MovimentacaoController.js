const db = require('../config/database');

class MovimentacaoController {
  static async criar(req, res, next) {
    const {
      produto_idproduto,
      usuario_idusuario,
      tipo,
      quantidade,
      descricao
    } = req.body;

    if (!produto_idproduto || !usuario_idusuario || !tipo || !quantidade || !descricao) {
      return res.status(400).json({
        erro: 'Todos os campos são obrigatórios para registrar a movimentação'
      });
    }

    const qtd = parseFloat(quantidade);
    if (isNaN(qtd) || qtd <= 0) {
      return res.status(400).json({
        erro: 'A quantidade deve ser um número maior que zero'
      });
    }

    const tipoUpper = tipo.toUpperCase();
    if (tipoUpper !== 'ENTRADA' && tipoUpper !== 'SAIDA') {
      return res.status(400).json({
        erro: 'Tipo de movimentação inválido. Deve ser ENTRADA ou SAIDA'
      });
    }

    let connection;
    try {
      connection = await db.getConnection();
      await connection.beginTransaction();

      // 1. Obter produto atual com lock para update
      const [produtos] = await connection.query(
        'SELECT idproduto, nome, quantidade_estoque FROM produto WHERE idproduto = ? FOR UPDATE',
        [produto_idproduto]
      );

      if (produtos.length === 0) {
        await connection.rollback();
        return res.status(404).json({ erro: 'Produto selecionado não foi encontrado' });
      }

      const produtoAtual = produtos[0];
      const estoqueAtual = parseFloat(produtoAtual.quantidade_estoque);

      if (tipoUpper === 'SAIDA' && estoqueAtual < qtd) {
        await connection.rollback();
        return res.status(400).json({
          erro: `Saldo insuficiente em estoque. Saldo atual: ${estoqueAtual}, saída solicitada: ${qtd}`
        });
      }

      // 2. Inserir registro na tabela movimentacao
      const sqlMovimentacao = `
        INSERT INTO movimentacao (
          produto_idproduto,
          usuario_idusuario,
          tipo,
          quantidade,
          data_hora,
          descricao
        ) VALUES (?, ?, ?, ?, NOW(), ?)
      `;
      const [resMov] = await connection.query(sqlMovimentacao, [
        produto_idproduto,
        usuario_idusuario,
        tipoUpper,
        qtd,
        descricao
      ]);

      // 3. Executar UPDATE no produto (+ para ENTRADA, - para SAIDA)
      const sqlUpdateProduto = tipoUpper === 'ENTRADA'
        ? 'UPDATE produto SET quantidade_estoque = quantidade_estoque + ? WHERE idproduto = ?'
        : 'UPDATE produto SET quantidade_estoque = quantidade_estoque - ? WHERE idproduto = ?';

      await connection.query(sqlUpdateProduto, [qtd, produto_idproduto]);

      await connection.commit();

      return res.status(201).json({
        idmovimentacao: resMov.insertId,
        mensagem: 'Movimentação registrada com sucesso e estoque atualizado!'
      });
    } catch (error) {
      if (connection) await connection.rollback();
      next(error);
    } finally {
      if (connection) connection.release();
    }
  }

  static async listarRecentes(req, res, next) {
    try {
      const limite = Number(req.query.limite) || 15;
      const sql = `
        SELECT 
          m.idmovimentacao,
          m.produto_idproduto,
          p.nome AS produto_nome,
          p.unidade_medida,
          m.usuario_idusuario,
          u.nome_usuario AS usuario_nome,
          m.tipo,
          m.quantidade,
          DATE_FORMAT(m.data_hora, '%d/%m/%Y %H:%i:%s') AS data_hora_formatada,
          m.data_hora,
          m.descricao
        FROM movimentacao m
        INNER JOIN produto p ON m.produto_idproduto = p.idproduto
        INNER JOIN usuario u ON m.usuario_idusuario = u.idusuario
        ORDER BY m.data_hora DESC, m.idmovimentacao DESC
        LIMIT ?
      `;
      const [movimentacoes] = await db.query(sql, [limite]);
      return res.status(200).json(movimentacoes);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = MovimentacaoController;
