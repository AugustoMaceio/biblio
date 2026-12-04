-- Dados de exemplo para desenvolvimento (npm run seed). Só é aplicado com o acervo vazio.
INSERT INTO obra (titulo, autor) VALUES
  ('Engenharia de Software', 'Ian Sommerville'),
  ('UML: Guia do Usuário', 'Booch, Rumbaugh e Jacobson'),
  ('Padrões de Projeto', 'Gamma, Helm, Johnson e Vlissides'),
  ('Código Limpo', 'Robert C. Martin'),
  ('Arquitetura Limpa', 'Robert C. Martin');

INSERT INTO exemplar (tombo, obra_id, consulta_local)
SELECT v.tombo, o.id, v.consulta_local
FROM (VALUES
  ('T-0001', 'Engenharia de Software', FALSE), ('T-0002', 'Engenharia de Software', FALSE),
  ('T-0003', 'UML: Guia do Usuário', FALSE),   ('T-0004', 'UML: Guia do Usuário', FALSE),
  ('T-0005', 'Padrões de Projeto', FALSE),     ('T-0006', 'Padrões de Projeto', FALSE),
  ('T-0007', 'Código Limpo', FALSE),           ('T-0008', 'Código Limpo', FALSE),
  ('T-0009', 'Arquitetura Limpa', FALSE),      ('T-0010', 'Arquitetura Limpa', TRUE)  -- RN05
) AS v(tombo, titulo, consulta_local)
JOIN obra o ON o.titulo = v.titulo;
