package com.ticketnest.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class TicketNestApplication {
    public static void main(String[] args) {
        SpringApplication.run(TicketNestApplication.class, args);
    }
}
