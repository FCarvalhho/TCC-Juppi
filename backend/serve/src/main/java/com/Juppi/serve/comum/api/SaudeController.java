package com.Juppi.serve.comum.api;

import com.Juppi.serve.comum.api.dto.SaudeResponse;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/saude")
public class SaudeController {
    @GetMapping
    public SaudeResponse verificar() {
        return new SaudeResponse("Juppi", "online");
    }
}
