package in.kaamdost.api;

import in.kaamdost.api.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
@EnableJpaAuditing
public class KaamdostApplication {

    public static void main(String[] args) {
        SpringApplication.run(KaamdostApplication.class, args);
    }
}
