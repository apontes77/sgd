UPDATE adolescentes
   SET ativo = true,
       atualizado_em = CURRENT_TIMESTAMP
 WHERE ativo = false;
