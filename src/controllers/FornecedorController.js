const db = require('../config/database');

class FornecedorController {
  static async listar(req, res, next) {
    try {
      const { busca } = req.query;

      let sql = `
        SELECT 
          f.idfornecedor,
          f.endereco_idendereco,
          f.nome,
          f.cnpj,
          f.telefone,
          f.email,
          f.nome_contato,
          e.cidade,
          e.uf,
          e.pais,
          e.cep,
          e.logradouro,
          e.numero,
          e.bairro,
          e.complemento
        FROM fornecedor f
        INNER JOIN endereco e ON f.endereco_idendereco = e.idendereco
        WHERE 1=1
      `;
      const params = [];

      if (busca) {
        sql += ' AND (f.nome LIKE ? OR f.cnpj LIKE ?)';
        params.push(`%${busca}%`, `%${busca}%`);
      }

      sql += ' ORDER BY f.nome ASC';

      const [fornecedores] = await db.query(sql, params);
      return res.status(200).json(fornecedores);
    } catch (error) {
      next(error);
    }
  }

  static async buscarPorId(req, res, next) {
    try {
      const { id } = req.params;
      const sql = `
        SELECT 
          f.idfornecedor,
          f.endereco_idendereco,
          f.nome,
          f.cnpj,
          f.telefone,
          f.email,
          f.nome_contato,
          e.cidade,
          e.uf,
          e.pais,
          e.cep,
          e.logradouro,
          e.numero,
          e.bairro,
          e.complemento
        FROM fornecedor f
        INNER JOIN endereco e ON f.endereco_idendereco = e.idendereco
        WHERE f.idfornecedor = ?
      `;
      const [rows] = await db.query(sql, [id]);
      const fornecedor = rows[0] || null;

      if (!fornecedor) {
        return res.status(404).json({ erro: 'Fornecedor não encontrado' });
      }
      return res.status(200).json(fornecedor);
    } catch (error) {
      next(error);
    }
  }

  static async criar(req, res, next) {
    const {
      nome,
      cnpj,
      telefone,
      email,
      nome_contato,
      cep,
      logradouro,
      numero,
      bairro,
      complemento,
      cidade,
      uf,
      pais
    } = req.body;

    if (!nome || !cnpj || !telefone || !cep || !logradouro || !numero || !bairro || !cidade || !uf) {
      return res.status(400).json({
        erro: 'Preencha todos os campos obrigatórios da empresa e do endereço'
      });
    }

    let connection;
    try {
      connection = await db.getConnection();
      await connection.beginTransaction();

      // 1. Inserir na tabela endereco
      const sqlEndereco = `
        INSERT INTO endereco (
          cidade, uf, pais, cep, logradouro, numero, bairro, complemento
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const [resEndereco] = await connection.query(sqlEndereco, [
        cidade,
        uf,
        pais || 'Brasil',
        cep,
        logradouro,
        numero,
        bairro,
        complemento || null
      ]);

      const idendereco = resEndereco.insertId;

      // 2. Inserir na tabela fornecedor
      const sqlFornecedor = `
        INSERT INTO fornecedor (
          endereco_idendereco, nome, cnpj, telefone, email, nome_contato
        ) VALUES (?, ?, ?, ?, ?, ?)
      `;
      const [resFornecedor] = await connection.query(sqlFornecedor, [
        idendereco,
        nome,
        cnpj,
        telefone,
        email || '',
        nome_contato || ''
      ]);

      await connection.commit();

      return res.status(201).json({
        idfornecedor: resFornecedor.insertId,
        mensagem: 'Fornecedor e endereço cadastrados com sucesso'
      });
    } catch (error) {
      if (connection) await connection.rollback();
      next(error);
    } finally {
      if (connection) connection.release();
    }
  }

  static async atualizar(req, res, next) {
    const { id } = req.params;
    const {
      nome,
      cnpj,
      telefone,
      email,
      nome_contato,
      cep,
      logradouro,
      numero,
      bairro,
      complemento,
      cidade,
      uf,
      pais
    } = req.body;

    if (!nome || !cnpj || !telefone || !cep || !logradouro || !numero || !bairro || !cidade || !uf) {
      return res.status(400).json({
        erro: 'Preencha todos os campos obrigatórios da empresa e do endereço'
      });
    }

    let connection;
    try {
      connection = await db.getConnection();
      await connection.beginTransaction();

      const [rows] = await connection.query(
        'SELECT endereco_idendereco FROM fornecedor WHERE idfornecedor = ?',
        [id]
      );

      if (rows.length === 0) {
        await connection.rollback();
        return res.status(404).json({ erro: 'Fornecedor não encontrado para atualização' });
      }

      const idendereco = rows[0].endereco_idendereco;

      await connection.query(
        `UPDATE fornecedor SET
          nome = ?, cnpj = ?, telefone = ?, email = ?, nome_contato = ?
        WHERE idfornecedor = ?`,
        [nome, cnpj, telefone, email || '', nome_contato || '', id]
      );

      await connection.query(
        `UPDATE endereco SET
          cidade = ?, uf = ?, pais = ?, cep = ?, logradouro = ?, numero = ?, bairro = ?, complemento = ?
        WHERE idendereco = ?`,
        [
          cidade,
          uf,
          pais || 'Brasil',
          cep,
          logradouro,
          numero,
          bairro,
          complemento || null,
          idendereco
        ]
      );

      await connection.commit();
      return res.status(200).json({ mensagem: 'Fornecedor e endereço atualizados com sucesso' });
    } catch (error) {
      if (connection) await connection.rollback();
      next(error);
    } finally {
      if (connection) connection.release();
    }
  }

  static async deletar(req, res, next) {
    const connection = await db.getConnection();
    try {
      const { id } = req.params;

      await connection.beginTransaction();

      const [rows] = await connection.query(
        'SELECT endereco_idendereco FROM fornecedor WHERE idfornecedor = ?',
        [id]
      );

      if (rows.length === 0) {
        await connection.rollback();
        return res.status(404).json({ erro: 'Fornecedor não encontrado' });
      }

      const idendereco = rows[0].endereco_idendereco;

      // 1. Deletar fornecedor (dispara erro 1451 se houver vínculo em produto_fornecedor)
      await connection.query('DELETE FROM fornecedor WHERE idfornecedor = ?', [id]);

      // 2. Deletar endereço associado
      await connection.query('DELETE FROM endereco WHERE idendereco = ?', [idendereco]);

      await connection.commit();
      return res.status(200).json({ mensagem: 'Fornecedor e endereço excluídos com sucesso' });
    } catch (error) {
      if (connection) await connection.rollback();
      next(error);
    } finally {
      if (connection) connection.release();
    }
  }
}

module.exports = FornecedorController;
