-- UC04 Renovar Empréstimo (feature 007-renovar-emprestimo). RN06: renovações por item.
ALTER TABLE item_emprestimo ADD COLUMN renovacoes INTEGER NOT NULL DEFAULT 0 CHECK (renovacoes >= 0);
