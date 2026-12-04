package com.sisgestion_back.sigestion_back.controller;

import com.sisgestion_back.sigestion_back.model.dto.ProyectoPublicacionDTO;
import com.sisgestion_back.sigestion_back.model.dto.ProyectoRequestDTO;
import com.sisgestion_back.sigestion_back.model.dto.ProyectoResponseDTO;
import com.sisgestion_back.sigestion_back.service.ProyectoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

@RestController
@RequestMapping("/Proyectos")
@RequiredArgsConstructor
@CrossOrigin(originPatterns = "http://localhost:4200/")
public class ProyectoController {

    private final ProyectoService proyectoService;

    @Value("${app.storage.proyectos:D:/FICHAS TECNICAS}")
    private String storageDir;

    private static final Set<String> EXTENSIONES_PERMITIDAS = Set.of("pdf", "jpg", "jpeg", "png");

    @GetMapping
    public ResponseEntity<List<ProyectoResponseDTO>> getAllProyectos() {
        List<ProyectoResponseDTO> proyectos = proyectoService.getAllProyectos();
        return new ResponseEntity<>(proyectos, HttpStatus.OK);
    }

    @GetMapping("/gestion")
    @PreAuthorize("hasAnyRole('ADMIN','SECRETARIO')")
    public ResponseEntity<List<ProyectoResponseDTO>> getAllProyectosGestion() {
        List<ProyectoResponseDTO> proyectos = proyectoService.getAllProyectosGestion();
        return new ResponseEntity<>(proyectos, HttpStatus.OK);
    }

    @GetMapping("/pendientes")
    @PreAuthorize("hasAnyRole('ADMIN','SECRETARIO')")
    public ResponseEntity<List<ProyectoResponseDTO>> getProyectosPendientes() {
        List<ProyectoResponseDTO> proyectos = proyectoService.getProyectosPendientes();
        return new ResponseEntity<>(proyectos, HttpStatus.OK);
    }

    @GetMapping("/{proyectopk}")
    public ResponseEntity<ProyectoResponseDTO> getProyectoById(@PathVariable Long proyectopk) {
        ProyectoResponseDTO proyecto = proyectoService.getProyectoById(proyectopk);
        return new ResponseEntity<>(proyecto, HttpStatus.OK);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SECRETARIO')")
    public ResponseEntity<ProyectoResponseDTO> createProyecto(@Validated @RequestBody ProyectoRequestDTO proyectoDTO) {
        ProyectoResponseDTO createdProyecto = proyectoService.createProyecto(proyectoDTO);
        return new ResponseEntity<>(createdProyecto, HttpStatus.CREATED);
    }

    @PutMapping("/{proyectopk}")
    @PreAuthorize("hasAnyRole('ADMIN','SECRETARIO')")
    public ResponseEntity<ProyectoResponseDTO> updateProyecto(@PathVariable Long proyectopk, @Valid @RequestBody ProyectoRequestDTO proyectoDTO) {
        ProyectoResponseDTO uptdateProyecto = proyectoService.updateProyecto(proyectopk, proyectoDTO);
        return new ResponseEntity<>(uptdateProyecto, HttpStatus.OK);
    }

    @PatchMapping("/{proyectopk}/publicacion")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ProyectoResponseDTO> cambiarEstadoPublicacion(
            @PathVariable Long proyectopk,
            @Valid @RequestBody ProyectoPublicacionDTO publicacionDTO) {
        ProyectoResponseDTO proyectoActualizado = proyectoService.cambiarEstadoPublicacion(proyectopk, publicacionDTO);
        return new ResponseEntity<>(proyectoActualizado, HttpStatus.OK);
    }

    @DeleteMapping("/{proyectopk}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteProyecto(@PathVariable Long proyectopk) {
        proyectoService.deleteProyecto(proyectopk);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    // =========================================================================
    // ENDPOINTS PARA ARCHIVOS TÉCNICOS / EVIDENCIAS EN DISCO (D:\FICHAS TECNICAS)
    // =========================================================================

    @PostMapping("/{proyectopk}/archivo")
    @PreAuthorize("hasAnyRole('ADMIN','SECRETARIO')")
    public ResponseEntity<?> subirArchivoProyecto(
            @PathVariable Long proyectopk,
            @RequestParam("archivo") MultipartFile archivo) {

        if (archivo.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", "El archivo está vacío."));
        }

        String originalFilename = archivo.getOriginalFilename();
        String extension = obtenerExtension(originalFilename);

        if (!EXTENSIONES_PERMITIDAS.contains(extension.toLowerCase())) {
            return ResponseEntity.badRequest().body(
                    Map.of("mensaje", "Formato no permitido. Solo se aceptan PDF, JPG o PNG.")
            );
        }

        try {
            Path directorio = Paths.get(storageDir).toAbsolutePath().normalize();
            Files.createDirectories(directorio);

            limpiarArchivosPrevios(directorio, proyectopk);

            String nombreEstandar = "proyecto_" + proyectopk + "." + extension.toLowerCase();
            Path destino = directorio.resolve(nombreEstandar);

            Files.copy(archivo.getInputStream(), destino, StandardCopyOption.REPLACE_EXISTING);

            return ResponseEntity.ok(Map.of(
                    "mensaje", "Archivo guardado correctamente",
                    "nombreArchivo", nombreEstandar,
                    "tamanoBytes", archivo.getSize()
            ));

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("mensaje", "Error al almacenar el archivo en el servidor."));
        }
    }

    @GetMapping("/{proyectopk}/archivo")
    public ResponseEntity<Resource> descargarArchivoProyecto(@PathVariable Long proyectopk) {
        try {
            Path directorio = Paths.get(storageDir).toAbsolutePath().normalize();
            if (!Files.exists(directorio)) {
                return ResponseEntity.notFound().build();
            }

            Path archivoEncontrado = null;

            // 1. Buscar por el formato estandarizado nuevo: proyecto_{ID}.ext
            try (Stream<Path> files = Files.list(directorio)) {
                archivoEncontrado = files
                        .filter(Files::isRegularFile)
                        .filter(path -> path.getFileName().toString().toLowerCase()
                                .startsWith("proyecto_" + proyectopk + "."))
                        .findFirst()
                        .orElse(null);
            }

            // 2. Si no existe, buscar por el nombre del proyecto en la BD (ej. "METRICS - Sistema de Gestión de Indicadores.pdf")
            if (archivoEncontrado == null) {
                ProyectoResponseDTO proyecto = proyectoService.getProyectoById(proyectopk);
                if (proyecto != null && proyecto.getXnombreProyecto() != null) {
                    String nombreProyectoLower = proyecto.getXnombreProyecto().trim().toLowerCase();

                    try (Stream<Path> files = Files.list(directorio)) {
                        archivoEncontrado = files
                                .filter(Files::isRegularFile)
                                .filter(path -> {
                                    String fileName = path.getFileName().toString();
                                    int dotIndex = fileName.lastIndexOf('.');
                                    if (dotIndex <= 0) return false;
                                    String baseName = fileName.substring(0, dotIndex).trim().toLowerCase();
                                    String ext = fileName.substring(dotIndex + 1).toLowerCase();
                                    return baseName.equals(nombreProyectoLower) && EXTENSIONES_PERMITIDAS.contains(ext);
                                })
                                .findFirst()
                                .orElse(null);
                    }
                }
            }

            if (archivoEncontrado == null || !Files.exists(archivoEncontrado)) {
                return ResponseEntity.notFound().build();
            }

            Resource resource = new UrlResource(archivoEncontrado.toUri());
            String contentType = Files.probeContentType(archivoEncontrado);
            if (contentType == null) {
                contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + archivoEncontrado.getFileName().toString() + "\"")
                    .body(resource);

        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @DeleteMapping("/{proyectopk}/archivo")
    @PreAuthorize("hasAnyRole('ADMIN','SECRETARIO')")
    public ResponseEntity<?> eliminarArchivoProyecto(@PathVariable Long proyectopk) {
        try {
            Path directorio = Paths.get(storageDir).toAbsolutePath().normalize();
            if (Files.exists(directorio)) {
                limpiarArchivosPrevios(directorio, proyectopk);
            }
            return ResponseEntity.ok(Map.of("mensaje", "Archivo eliminado correctamente."));
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("mensaje", "No se pudo eliminar el archivo del servidor."));
        }
    }

    private void limpiarArchivosPrevios(Path directorio, Long proyectopk) throws IOException {
        try (Stream<Path> stream = Files.list(directorio)) {
            stream.filter(path -> path.getFileName().toString().toLowerCase().startsWith("proyecto_" + proyectopk + "."))
                    .forEach(path -> {
                        try {
                            Files.deleteIfExists(path);
                        } catch (IOException ignored) {}
                    });
        }
    }

    private String obtenerExtension(String filename) {
        if (filename == null || !filename.contains(".")) return "";
        return filename.substring(filename.lastIndexOf(".") + 1);
    }
}