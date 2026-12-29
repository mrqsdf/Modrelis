package fr.mrqsdf.modrelisbackend.configuration;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.AbstractResourceResolver;
import org.springframework.web.servlet.resource.ResourceResolverChain;

import java.util.List;
import java.util.regex.Pattern;

@Configuration
class FrontendResources implements WebMvcConfigurer {
    private static final String PROJECT_TEMPLATE = "project-build-template";
    private static final String ITEM_TEMPLATE = "build-template";
    private static final Pattern PROJECT = Pattern.compile("^project-[^/]+");
    private static final Pattern ITEM = Pattern.compile("^/(c|p)/(?!__next\\.|index\\.(?:html|txt)(?:/|$))[^/]+");

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(false)
                .addResolver(new ExportResolver());
    }

    private static final class ExportResolver extends AbstractResourceResolver {
        @Override
        protected Resource resolveResourceInternal(HttpServletRequest request, String path,
                                                   List<? extends Resource> locations, ResourceResolverChain chain) {
            Resource direct = chain.resolveResource(request, path, locations);
            if (direct != null && direct.isReadable()) {
                return direct;
            }

            var project = PROJECT.matcher(path);
            if (project.find()) {
                String suffix = path.substring(project.end());
                var item = ITEM.matcher(suffix);
                if (item.find()) {
                    suffix = "/" + item.group(1) + "/" + ITEM_TEMPLATE + suffix.substring(item.end());
                }
                path = PROJECT_TEMPLATE + suffix;
                Resource exported = chain.resolveResource(request, path, locations);
                if (exported != null && exported.isReadable()) {
                    return exported;
                }
            }
            return chain.resolveResource(request, path + (path.isEmpty() || path.endsWith("/") ? "" : "/")
                    + "index.html", locations);
        }

        @Override
        protected String resolveUrlPathInternal(String path, List<? extends Resource> locations,
                                                ResourceResolverChain chain) {
            return chain.resolveUrlPath(path, locations);
        }
    }
}
