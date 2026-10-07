package pawel.michon.timeManagement.api_gateway.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerResponse;

import static org.springframework.cloud.gateway.server.mvc.filter.BeforeFilterFunctions.uri;
import static org.springframework.cloud.gateway.server.mvc.filter.BeforeFilterFunctions.addRequestHeader;
import static org.springframework.cloud.gateway.server.mvc.handler.GatewayRouterFunctions.route;
import static org.springframework.cloud.gateway.server.mvc.handler.HandlerFunctions.http;

@Configuration
class FilterConfiguration {

//    @Bean
//    public RouterFunction<ServerResponse> gatewayRouterFunctionsAddReqHeader() {
//        return route("add_request_header_route")
//                .GET("/**", http())
//                .before(uri("/**"))
//                .before(addRequestHeader("X-Request-red", "blue")).build();
//    }
}