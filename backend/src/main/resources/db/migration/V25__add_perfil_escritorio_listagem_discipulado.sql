ALTER TABLE usuario_perfis ALTER COLUMN perfil TYPE VARCHAR(40);

ALTER TABLE usuario_perfis DROP CONSTRAINT ck_usuario_perfis_perfil;

ALTER TABLE usuario_perfis
    ADD CONSTRAINT ck_usuario_perfis_perfil CHECK (
        perfil IN (
            'ADMIN',
            'GERENTE',
            'DISCIPULADOR',
            'CO_LIDER',
            'ESCRITORIO_LISTAGEM_DISCIPULADO'
        )
    );
