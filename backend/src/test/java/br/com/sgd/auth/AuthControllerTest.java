package br.com.sgd.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import br.com.sgd.user.Role;
import br.com.sgd.user.User;

class AuthControllerTest {
  private final AuthController controller = new AuthController(null);

  @Test
  void devolveUsuarioAutenticado() {
    User user = new User("Admin", "admin@sgd.local", "hash", Set.of(Role.ADMIN));
    var authentication = new UsernamePasswordAuthenticationToken(user, null, Set.of());

    AuthController.UserResponse response = controller.me(authentication);

    assertThat(response.email()).isEqualTo("admin@sgd.local");
    assertThat(response.perfis()).containsExactly(Role.ADMIN);
  }

  @Test
  void rejeitaPrincipalQueNaoEhUsuario() {
    var authentication = new UsernamePasswordAuthenticationToken("anonymous", null, Set.of());

    assertThatThrownBy(() -> controller.me(authentication))
        .isInstanceOf(AuthService.InvalidTokenException.class);
  }
}
