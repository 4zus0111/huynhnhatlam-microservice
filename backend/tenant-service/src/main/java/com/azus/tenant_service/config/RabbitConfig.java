package com.azus.tenant_service.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {
    public static final String EXCHANGE = "bhms.rental.events";
    public static final String QUEUE = "tenant.contract-created";
    public static final String ROUTING_KEY = "contract.created";
    public static final String TERMINATED_QUEUE = "tenant.contract-terminated";
    public static final String TERMINATED_ROUTING_KEY = "contract.terminated";
    public static final String DEAD_LETTER_EXCHANGE = "bhms.rental.events.dlx";
    public static final String DEAD_LETTER_QUEUE = "tenant.contract-created.dead";

    @Bean
    TopicExchange rentalEventsExchange() { return new TopicExchange(EXCHANGE, true, false); }

    @Bean
    Queue contractCreatedQueue() {
        return QueueBuilder.durable(QUEUE)
                .deadLetterExchange(DEAD_LETTER_EXCHANGE)
                .deadLetterRoutingKey(ROUTING_KEY + ".invalid")
                .build();
    }

    @Bean
    Binding contractCreatedBinding(Queue contractCreatedQueue, TopicExchange rentalEventsExchange) {
        return BindingBuilder.bind(contractCreatedQueue).to(rentalEventsExchange).with(ROUTING_KEY);
    }

    @Bean
    Queue contractTerminatedQueue() { return QueueBuilder.durable(TERMINATED_QUEUE)
            .deadLetterExchange(DEAD_LETTER_EXCHANGE)
            .deadLetterRoutingKey(TERMINATED_ROUTING_KEY + ".invalid")
            .build(); }

    @Bean
    Binding contractTerminatedBinding(Queue contractTerminatedQueue, TopicExchange rentalEventsExchange) {
        return BindingBuilder.bind(contractTerminatedQueue).to(rentalEventsExchange).with(TERMINATED_ROUTING_KEY);
    }

    @Bean
    TopicExchange rentalEventsDeadLetterExchange() { return new TopicExchange(DEAD_LETTER_EXCHANGE, true, false); }

    @Bean
    Queue invalidContractEventsQueue() { return new Queue(DEAD_LETTER_QUEUE, true); }

    @Bean
    Binding invalidContractEventsBinding(Queue invalidContractEventsQueue, TopicExchange rentalEventsDeadLetterExchange) {
        return BindingBuilder.bind(invalidContractEventsQueue).to(rentalEventsDeadLetterExchange).with("contract.*.invalid");
    }
}
