package br.com.sgd.organizacao;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;

import br.com.sgd.user.Role;
import br.com.sgd.user.User;
import br.com.sgd.user.UserRepository;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class EscritorioListagemDiscipuladoHttpTest {
  private static final String SENHA = "senha-inicial-segura";

  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;
  @Autowired UserRepository usuarios;
  @Autowired GerenciaRepository gerencias;
  @Autowired DiscipuladoRepository discipulados;
  @Autowired PasswordEncoder passwords;

  private User admin;
  private User escritorio;
  private User lider;
  private Discipulado regular;
  private Discipulado formacao;

  @BeforeEach
  void preparar() {
    String s = UUID.randomUUID().toString();
    admin = usuario("Admin", "admin-esc-" + s, Role.ADMIN);
    escritorio = usuario("Escritorio", "escritorio-esc-" + s, Role.ESCRITORIO_LISTAGEM_DISCIPULADO);
    User gerente = usuario("Gerente", "gerente-esc-" + s, Role.GERENTE);
    lider = usuario("Lider", "lider-esc-" + s, Role.DISCIPULADOR);
    User liderFormacao = usuario("Lider Formacao", "lider-form-esc-" + s, Role.DISCIPULADOR);

    Gerencia centro =
        gerencias.saveAndFlush(
            new Gerencia("Centro Esc", Sexo.MASCULINO, Set.of(FaixaEtaria.DE_15_MAIS), gerente));
    regular =
        discipulados.saveAndFlush(
            new Discipulado("Regular Esc", Sexo.MASCULINO, FaixaEtaria.DE_15_MAIS, centro, lider));
    formacao =
        discipulados.saveAndFlush(
            new Discipulado(
                "Formacao Esc", Sexo.FEMININO, FaixaEtaria.DE_15_MAIS, null, liderFormacao, true));
  }

  @Test
  void listaDiscipuladosRegularesEOmiteFormacao() throws Exception {
    mvc.perform(
            get("/api/v1/discipulados")
                .param("size", "100")
                .header(HttpHeaders.AUTHORIZATION, bearer(token(escritorio))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[?(@.nome == 'Regular Esc')]").isNotEmpty())
        .andExpect(jsonPath("$.content[?(@.nome == 'Formacao Esc')]").isEmpty());

    mvc.perform(
            get("/api/v1/discipulados")
                .param("emFormacao", "true")
                .header(HttpHeaders.AUTHORIZATION, bearer(token(escritorio))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content").isEmpty());
  }

  @Test
  void listaMembrosDoDiscipuladoRegularENegaFormacao() throws Exception {
    long adolescenteId = criarAdolescente(regular.getId(), "Ana Escritorio");

    mvc.perform(
            get("/api/v1/adolescentes")
                .param("discipuladoId", String.valueOf(regular.getId()))
                .header(HttpHeaders.AUTHORIZATION, bearer(token(escritorio))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[?(@.id == " + adolescenteId + ")]").isNotEmpty());

    mvc.perform(
            get("/api/v1/adolescentes")
                .param("discipuladoId", String.valueOf(formacao.getId()))
                .header(HttpHeaders.AUTHORIZATION, bearer(token(escritorio))))
        .andExpect(status().isForbidden());
  }

  @Test
  void naoAcessaFichaFamiliasEscritaChamadasPaineisRelatoriosNemUsuarios() throws Exception {
    long adolescenteId = criarAdolescente(regular.getId(), "Bia Escritorio");
    String auth = bearer(token(escritorio));

    mvc.perform(get("/api/v1/familias").header(HttpHeaders.AUTHORIZATION, auth))
        .andExpect(status().isForbidden());
    mvc.perform(
            get("/api/v1/adolescentes/" + adolescenteId + "/familia")
                .header(HttpHeaders.AUTHORIZATION, auth))
        .andExpect(status().isForbidden());
    mvc.perform(
            post("/api/v1/adolescentes")
                .header(HttpHeaders.AUTHORIZATION, auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content(payloadCriacao(regular.getId(), "Nao Pode")))
        .andExpect(status().isForbidden());
    mvc.perform(
            patch("/api/v1/adolescentes/" + adolescenteId)
                .header(HttpHeaders.AUTHORIZATION, auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content(payloadAtualizacao(regular.getId(), "Nao Pode")))
        .andExpect(status().isForbidden());
    mvc.perform(
            get("/api/v1/encontros")
                .param("discipuladoId", String.valueOf(regular.getId()))
                .header(HttpHeaders.AUTHORIZATION, auth))
        .andExpect(status().isForbidden());
    mvc.perform(
            get("/api/v1/painel/admin")
                .param("dataInicio", "2026-01-01")
                .param("dataFim", "2026-01-31")
                .header(HttpHeaders.AUTHORIZATION, auth))
        .andExpect(status().isForbidden());
    mvc.perform(
            get("/api/v1/painel/desempenho-discipulados")
                .param("dataInicio", "2026-01-01")
                .param("dataFim", "2026-01-31")
                .header(HttpHeaders.AUTHORIZATION, auth))
        .andExpect(status().isForbidden());
    mvc.perform(
            get("/api/v1/relatorios/frequencia")
                .param("dataInicio", "2026-01-01")
                .param("dataFim", "2026-01-31")
                .header(HttpHeaders.AUTHORIZATION, auth))
        .andExpect(status().isForbidden());
    mvc.perform(get("/api/v1/usuarios").header(HttpHeaders.AUTHORIZATION, auth))
        .andExpect(status().isForbidden());
    mvc.perform(
            post("/api/v1/discipulados")
                .header(HttpHeaders.AUTHORIZATION, auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"nome\":\"Novo\",\"sexo\":\"MASCULINO\",\"faixaEtaria\":\"DE_15_MAIS\",\"gerenciaId\":"
                        + regular.getGerencia().getId()
                        + ",\"discipuladorId\":"
                        + lider.getId()
                        + "}"))
        .andExpect(status().isForbidden());
  }

  private long criarAdolescente(long discipuladoId, String nome) throws Exception {
    String criado =
        mvc.perform(
                post("/api/v1/adolescentes")
                    .header(HttpHeaders.AUTHORIZATION, bearer(token(admin)))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(payloadCriacao(discipuladoId, nome)))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return json.readTree(criado).get("id").asLong();
  }

  private static String payloadCriacao(long discipuladoId, String nome) {
    return """
        {
          "nome": "%s",
          "dataNascimento": "2010-01-15",
          "consentimentoEm": "2026-01-01",
          "categoria": "DISCIPULO",
          "discipuladoId": %d,
          "ativo": true,
          "dataInicio": "2026-01-01",
          "naoPossuiTelefone": true,
          "familia": %s
        }
        """
        .formatted(nome, discipuladoId, familiaNaoConstaJson());
  }

  private static String payloadAtualizacao(long discipuladoId, String nome) {
    return """
        {
          "nome": "%s",
          "dataNascimento": "2010-01-15",
          "consentimentoEm": "2026-01-01",
          "categoria": "DISCIPULO",
          "discipuladoId": %d,
          "ativo": true,
          "naoPossuiTelefone": true
        }
        """
        .formatted(nome, discipuladoId);
  }

  private static String familiaNaoConstaJson() {
    return """
        {
          "cep": "Não consta",
          "rua": "Não consta",
          "numero": "Não consta",
          "complemento": "Não consta",
          "bairro": "Não consta",
          "cidade": "Não consta",
          "situacaoIgreja": "NAO_CONSTA",
          "atuaOnde": "Não consta",
          "situacaoPais": "NAO_CONSTA",
          "descricao": "Não consta",
          "desafioFinanceiro": false,
          "desafioEmocional": false,
          "desafioEspiritual": false,
          "desafiosDescricao": "Não consta",
          "atividadesJuntas": "Não consta",
          "rotinaSemana": "Não consta",
          "irmaoDokmos": "Não consta",
          "pedidoOracao": "Não consta",
          "intervencao": "Não consta",
          "observacaoDiscipulador": "Não consta",
          "observacaoGerente": "Não consta",
          "responsavel1": {
            "nome": "Não consta",
            "parentesco": "Não consta",
            "estadoCivil": "Não consta",
            "profissao": "Não consta",
            "telefone": "Não consta",
            "email": "Não consta",
            "interessePessoal": "Não consta"
          },
          "responsavel2": {
            "nome": "Não consta",
            "parentesco": "Não consta",
            "estadoCivil": "Não consta",
            "profissao": "Não consta",
            "telefone": "Não consta",
            "email": "Não consta",
            "interessePessoal": "Não consta"
          }
        }
        """;
  }

  private User usuario(String nome, String prefixo, Role... perfis) {
    return usuarios.saveAndFlush(
        new User(nome, prefixo + "@sgd.local", passwords.encode(SENHA), Set.of(perfis)));
  }

  private String token(User usuario) throws Exception {
    String response =
        mvc.perform(
                post("/api/v1/autenticacao/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"email\":\"" + usuario.getEmail() + "\",\"senha\":\"" + SENHA + "\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return json.readTree(response).get("accessToken").asText();
  }

  private static String bearer(String token) {
    return "Bearer " + token;
  }
}
