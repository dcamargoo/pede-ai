package io.github.dcamargoo.pede_ai.controller;

import io.github.dcamargoo.pede_ai.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class StaticPagesIT extends AbstractIntegrationTest {

    @Test
    void shouldServeHomePage_withoutToken() throws Exception {
        mockMvc.perform(get("/index.html"))
                .andExpect(status().isOk());
    }

    @Test
    void shouldServeMenuAdminPage_withoutToken() throws Exception {
        mockMvc.perform(get("/cardapio-admin.html"))
                .andExpect(status().isOk());
    }

    @Test
    void shouldServeScriptsAndStyles_withoutToken() throws Exception {
        mockMvc.perform(get("/js/api.js"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/css/style.css"))
                .andExpect(status().isOk());
    }

    @Test
    void shouldStillProtectApi_withoutToken() throws Exception {
        mockMvc.perform(get("/api/v1/orders"))
                .andExpect(status().isUnauthorized());
    }
}
