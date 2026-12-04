package com.sisgestion_back.sigestion_back.config;

import com.sisgestion_back.sigestion_back.security.JWTConfigurer;
import com.sisgestion_back.sigestion_back.security.JWTFilter;
import com.sisgestion_back.sigestion_back.security.JwtAuthenticationEntryPoint;
import com.sisgestion_back.sigestion_back.security.TokenProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import lombok.RequiredArgsConstructor;

import static org.springframework.security.web.util.matcher.AntPathRequestMatcher.antMatcher;

@RequiredArgsConstructor
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class WebSecurityConfig {

    private final TokenProvider tokenProvider;
    private final JWTFilter jwtRequestFilter;
    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    private final UserDetailsService userDetailsService;

    @Bean
    public PasswordEncoder passwordEncoder(){
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(antMatcher("/auth/login")).permitAll()
                        .requestMatchers(antMatcher("/auth/forgot-password")).permitAll()
                        .requestMatchers(antMatcher("/auth/reset-password")).permitAll()
                        .requestMatchers(antMatcher("/auth/register/general")).permitAll()

                        .requestMatchers(antMatcher("/Cargos")).permitAll()
                        .requestMatchers(antMatcher("/Cargos/{cargopk}")).permitAll()
                        .requestMatchers(antMatcher("/Comisiones")).permitAll()
                        .requestMatchers(antMatcher("/Comisiones/{comisionpk}")).permitAll()
                        .requestMatchers(antMatcher("/Cortes")).permitAll()
                        .requestMatchers(antMatcher("/Cortes/{cortepk}")).permitAll()
                        .requestMatchers(antMatcher("/Ejes")).permitAll()
                        .requestMatchers(antMatcher("/Ejes/{ejepk}")).permitAll()
                        .requestMatchers(antMatcher("/Especialidades")).permitAll()
                        .requestMatchers(antMatcher("/Especialidades/{especialidadpk}")).permitAll()
                        .requestMatchers(antMatcher("/Estados")).permitAll()
                        .requestMatchers(antMatcher("/Estados/{estadopk}")).permitAll()
                        .requestMatchers(antMatcher("/Etiquetas")).permitAll()
                        .requestMatchers(antMatcher("/Etiquetas/{etiquetapk}")).permitAll()
                        .requestMatchers(antMatcher("/Jerarquias")).permitAll()
                        .requestMatchers(antMatcher("/Jerarquias{jerarquiapk}")).permitAll()
                        .requestMatchers(antMatcher("/Miembros")).permitAll()
                        .requestMatchers(antMatcher("/Miembros/{miembropk}")).permitAll()
                        .requestMatchers(antMatcher("/Periodos")).permitAll()
                        .requestMatchers(antMatcher("/Periodos/{periodopk}")).permitAll()
                        .requestMatchers(antMatcher("/Personas")).permitAll()
                        .requestMatchers(antMatcher("/Personas/{personalpk}")).permitAll()
                        .requestMatchers(antMatcher("/Presidentes")).permitAll()
                        .requestMatchers(antMatcher("/Presidentes/{presidentepk}")).permitAll()

                        // Proyectos: Consultas públicas vs Gestión autenticada
                        .requestMatchers(antMatcher("/Proyectos/gestion")).authenticated()
                        .requestMatchers(antMatcher("/Proyectos/pendientes")).authenticated()
                        .requestMatchers(antMatcher(HttpMethod.GET, "/Proyectos")).permitAll()
                        .requestMatchers(antMatcher(HttpMethod.GET, "/Proyectos/{proyectopk}")).permitAll()
                        .requestMatchers(antMatcher(HttpMethod.GET, "/Proyectos/{proyectopk}/archivo")).permitAll()
                        .requestMatchers(antMatcher(HttpMethod.HEAD, "/Proyectos/{proyectopk}/archivo")).permitAll()
                        .requestMatchers(antMatcher(HttpMethod.POST, "/Proyectos/{proyectopk}/archivo")).authenticated()
                        .requestMatchers(antMatcher(HttpMethod.DELETE, "/Proyectos/{proyectopk}/archivo")).authenticated()

                        .requestMatchers(antMatcher("/Rag/**")).permitAll()

                        .anyRequest().authenticated()
                )
                .formLogin(AbstractHttpConfigurer::disable)
                .exceptionHandling(e -> e.authenticationEntryPoint(jwtAuthenticationEntryPoint))
                .sessionManagement(h -> h.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .with(new JWTConfigurer(tokenProvider), Customizer.withDefaults());

        http.addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authenticationConfiguration) throws Exception {
        return authenticationConfiguration.getAuthenticationManager();
    }
}