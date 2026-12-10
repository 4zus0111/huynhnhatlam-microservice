package com.azus.contract_service.config;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {
    public static final String EXCHANGE = "bhms.rental.events";
    public static final String CONTRACT_CREATED = "contract.created";
    public static final String CONTRACT_TERMINATED = "contract.terminated";

    @Bean
    TopicExchange rentalEventsExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }
}
