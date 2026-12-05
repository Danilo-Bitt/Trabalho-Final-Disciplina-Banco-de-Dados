const db = require('../config/database');

class DashboardController {
  static async obterDashboard(req, res, next) {
    try {
      // 1. Total de produtos cadastrados
      const [totRows] = await db.query('SELECT COUNT(*) AS total FROM produto');
      const total_produtos = totRows[0].total || 0;

      // 2. Produtos com estoque baixo (quantidade_estoque <= estoque_minimo)
      const [baixoRows] = await db.query(`
        SELECT COUNT(*) AS total 
        FROM produto 
        WHERE quantidade_estoque <= estoque_minimo
      `);
      const estoque_baixo = baixoRows[0].total || 0;

      // 3. Insumos próximos ao vencimento (válidos nos próximos 30 dias ou já vencidos)
      const [vencRows] = await db.query(`
        SELECT COUNT(*) AS total 
        FROM produto 
        WHERE data_validade IS NOT NULL 
          AND data_validade <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      `);
      const vencimento = vencRows[0].total || 0;

      // 4. Últimas movimentações
      const sqlMovimentacoes = `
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
      const [ultimas_movimentacoes] = await db.query(sqlMovimentacoes, [15]);

      return res.status(200).json({
        kpis: {
          total_produtos,
          estoque_baixo,
          vencimento
        },
        movimentacoes: ultimas_movimentacoes
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = DashboardController;
