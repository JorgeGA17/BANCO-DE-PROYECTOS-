package com.sisgestion_back.sigestion_back.service;


import com.sisgestion_back.sigestion_back.mapper.ProyectoMapper;
import com.sisgestion_back.sigestion_back.model.dto.*;
import com.sisgestion_back.sigestion_back.model.entity.Corte;
import com.sisgestion_back.sigestion_back.model.entity.Estado;
import com.sisgestion_back.sigestion_back.model.entity.Proyecto;
import com.sisgestion_back.sigestion_back.repository.*;
import lombok.AllArgsConstructor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

import static com.sisgestion_back.sigestion_back.Audit.Config.JpaAuditingConfig.AuditContextUtils.*;


@Service
@AllArgsConstructor
public class ProyectoService {

    private final ProyectoRepository proyectoRepository;
    private final ProyectoMapper proyectoMapper;
    private final CorteRepository corteRepository;
    private final EstadoRepository estadoRepository;
    private final EspecialidadRepository especialidadRepository;
    private final JerarquiaRepository jerarquiaRepository;
    private final EjeRepository ejeRepository;
    private final EtiquetaRepository etiquetaRepository;
    private final PersonalRepository personalRepository;


    private <T> List<T> findAndGetEntitiesByIds(List<Long> ids, JpaRepository<T, Long> repository, String entityName) {
        if (ids == null || ids.isEmpty()) {
            return Collections.emptyList();
        }
        List<T> entities = repository.findAllById(ids);
        if (entities.size() != ids.size()) {
            throw new RuntimeException("Error: No todas las " + entityName + " fueron encontradas con los IDs proporcionados.");
        }
        return entities;
    }

    private boolean hasAnyRole(String... roles) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            String auth = authority.getAuthority();
            for (String role : roles) {
                if (auth.equals("ROLE_" + role) || auth.equals(role)) {
                    return true;
                }
            }
        }
        return false;
    }

    private Integer calculateNpeso(Proyecto proyecto) {
        if (proyecto.getXimpacto() == null && proyecto.getXinnovacion() == null
                && proyecto.getXsostenibilidad() == null && proyecto.getXreplicabilidad() == null) {
            return null;
        }
        int impacto = proyecto.getXimpacto() != null ? proyecto.getXimpacto() : 0;
        int innovacion = proyecto.getXinnovacion() != null ? proyecto.getXinnovacion() : 0;
        int sostenibilidad = proyecto.getXsostenibilidad() != null ? proyecto.getXsostenibilidad() : 0;
        int replicabilidad = proyecto.getXreplicabilidad() != null ? proyecto.getXreplicabilidad() : 0;
        return impacto + innovacion + sostenibilidad + replicabilidad;
    }

    private void setAuditFields(Proyecto proyecto) {
        proyecto.setCAudUidred("usuario_red_ejemplo"); // Aquí deberías obtenerlo del contexto o DTO
        proyecto.setCAudPc(getClientHostname()); // Obtiene el nombre del host (del servidor o del proxy, no cliente)
        proyecto.setNAudIp(getClientIpAddress()); // Obtiene la IP del cliente (si está detrás de proxy X-Forwarded-For)
        proyecto.setCAudMcaddr(getClientMacAddress()); // Muy difícil de obtener del cliente de forma fiable
    }

    @Transactional(readOnly = true)
    public List<ProyectoResponseDTO> getAllProyectos() {
        List<Proyecto> proyectos = proyectoRepository.findByPublicadoTrue();
        return proyectoMapper.convertToDTO(proyectos);
    }

    @Transactional(readOnly = true)
    public List<ProyectoResponseDTO> getAllProyectosGestion() {
        List<Proyecto> proyectos = proyectoRepository.findAll();
        return proyectoMapper.convertToDTO(proyectos);
    }

    @Transactional(readOnly = true)
    public List<ProyectoResponseDTO> getProyectosPendientes() {
        List<Proyecto> proyectos = proyectoRepository.findByPublicadoFalseOrPublicadoIsNull();
        return proyectoMapper.convertToDTO(proyectos);
    }

    @Transactional(readOnly = true)
    public ProyectoResponseDTO getProyectoById(Long proyectopk) {
        Proyecto proyecto = proyectoRepository.findById(proyectopk)
                .orElseThrow(()-> new RuntimeException("Proyecto no encontrado: " + proyectopk));

        if (!Boolean.TRUE.equals(proyecto.getPublicado()) && !hasAnyRole("ADMIN", "SECRETARIO")) {
            throw new AccessDeniedException("El proyecto aún no ha sido aprobado para publicación.");
        }

        return proyectoMapper.convertToDTO(proyecto);
    }

    @Transactional
    public ProyectoResponseDTO createProyecto(ProyectoRequestDTO proyectoRequestDTO) {
        // 1. Mapear DTO a entidad Proyecto (campos básicos)
        Proyecto proyecto = proyectoMapper.convertToEntity(proyectoRequestDTO);

        // 2. Todo proyecto nuevo requiere aprobación manual del ADMIN antes de publicarse
        proyecto.setPublicado(false);

        // 3. Obtener y asignar entidades ManyToOne (Corte y Estado)
        Corte corte = corteRepository.findById(proyectoRequestDTO.getCorteId())
                .orElseThrow(() -> new RuntimeException("Corte no encontrado con ID: " + proyectoRequestDTO.getCorteId()));
        Estado estado = estadoRepository.findById(proyectoRequestDTO.getEstadoId())
                .orElseThrow(() -> new RuntimeException("Estado no encontrado con ID: " + proyectoRequestDTO.getEstadoId()));
        proyecto.setCortefk(corte);
        proyecto.setEstadofk(estado);

        // 4. Obtener y asignar colecciones ManyToMany usando el método auxiliar
        proyecto.setEspecialidades(findAndGetEntitiesByIds(proyectoRequestDTO.getEspecialidadIds(), especialidadRepository, "Especialidad"));
        proyecto.setJerarquias(findAndGetEntitiesByIds(proyectoRequestDTO.getJerarquiaIds(), jerarquiaRepository, "Jerarquía"));
        proyecto.setEjes(findAndGetEntitiesByIds(proyectoRequestDTO.getEjeIds(), ejeRepository, "Eje"));
        proyecto.setEtiquetas(findAndGetEntitiesByIds(proyectoRequestDTO.getEtiquetaIds(), etiquetaRepository, "Etiqueta"));

        // 5. Calificaciones, evaluación y personal solo los asigna el ADMIN; si crea SECRETARIO se ignoran
        if (hasAnyRole("ADMIN")) {
            proyecto.setPersonal(findAndGetEntitiesByIds(proyectoRequestDTO.getPersonalIds(), personalRepository, "Personal"));
            proyecto.setNpeso(calculateNpeso(proyecto));
        } else {
            proyecto.setXinnovacion(null);
            proyecto.setXimpacto(null);
            proyecto.setXsostenibilidad(null);
            proyecto.setXreplicabilidad(null);
            proyecto.setXconceptoEval(null);
            proyecto.setXdescripEval(null);
            proyecto.setPersonal(Collections.emptyList());
            proyecto.setNpeso(null);
        }

        // Llenar los campos de auditoría que requieren información del contexto de la solicitud
        setAuditFields(proyecto);

        // 6. Guardar el proyecto y convertir a DTO de respuesta
        proyectoRepository.save(proyecto);
        return proyectoMapper.convertToDTO(proyecto);
    }

    @Transactional
    public ProyectoResponseDTO updateProyecto(Long proyectopk, ProyectoRequestDTO proyectoRequestDTO) {
        // 1. Encontrar el proyecto existente
        Proyecto proyecto = proyectoRepository.findById(proyectopk)
                .orElseThrow(()-> new RuntimeException("Proyecto no encontrado: " + " " +proyectopk));

        // 2. Actualizar campos directos del DTO (los que reporta el SECRETARIO/ADMIN)
        proyecto.setXnombreProyecto(proyectoRequestDTO.getXnombreProyecto());
        proyecto.setXproblematica(proyectoRequestDTO.getXproblematica());
        proyecto.setXresumen(proyectoRequestDTO.getXresumen());
        proyecto.setXobjetivoGeneral(proyectoRequestDTO.getXobjetivoGeneral());

        // 3. Actualizar relaciones ManyToOne si se proporcionan nuevos IDs
        Corte corte = corteRepository.findById(proyectoRequestDTO.getCorteId())
                .orElseThrow(() -> new RuntimeException("Corte no encontrado con ID: " + proyectoRequestDTO.getCorteId()));
        Estado estado = estadoRepository.findById(proyectoRequestDTO.getEstadoId())
                .orElseThrow(() -> new RuntimeException("Estado no encontrado con ID: " + proyectoRequestDTO.getEstadoId()));
        proyecto.setCortefk(corte);
        proyecto.setEstadofk(estado);

        // 4. Actualizar colecciones ManyToMany base
        proyecto.setEspecialidades(findAndGetEntitiesByIds(proyectoRequestDTO.getEspecialidadIds(), especialidadRepository, "Especialidad"));
        proyecto.setJerarquias(findAndGetEntitiesByIds(proyectoRequestDTO.getJerarquiaIds(), jerarquiaRepository, "Jerarquía"));
        proyecto.setEjes(findAndGetEntitiesByIds(proyectoRequestDTO.getEjeIds(), ejeRepository, "Eje"));
        proyecto.setEtiquetas(findAndGetEntitiesByIds(proyectoRequestDTO.getEtiquetaIds(), etiquetaRepository, "Etiqueta"));

        // 5. Solo ADMIN puede modificar calificaciones, evaluación y personal; SECRETARIO conserva los valores existentes
        boolean isAdmin = hasAnyRole("ADMIN");
        if (isAdmin) {
            if (proyectoRequestDTO.getXinnovacion() != null) {
                proyecto.setXinnovacion(proyectoRequestDTO.getXinnovacion());
            }
            if (proyectoRequestDTO.getXimpacto() != null) {
                proyecto.setXimpacto(proyectoRequestDTO.getXimpacto());
            }
            if (proyectoRequestDTO.getXsostenibilidad() != null) {
                proyecto.setXsostenibilidad(proyectoRequestDTO.getXsostenibilidad());
            }
            if (proyectoRequestDTO.getXreplicabilidad() != null) {
                proyecto.setXreplicabilidad(proyectoRequestDTO.getXreplicabilidad());
            }
            if (proyectoRequestDTO.getXconceptoEval() != null) {
                proyecto.setXconceptoEval(proyectoRequestDTO.getXconceptoEval());
            }
            if (proyectoRequestDTO.getXdescripEval() != null) {
                proyecto.setXdescripEval(proyectoRequestDTO.getXdescripEval());
            }
            if (proyectoRequestDTO.getPersonalIds() != null) {
                proyecto.setPersonal(findAndGetEntitiesByIds(proyectoRequestDTO.getPersonalIds(), personalRepository, "Personal"));
            }
            proyecto.setNpeso(calculateNpeso(proyecto));
        }

        // Si un SECRETARIO actualiza el proyecto, vuelve a estado pendiente para nueva revisión del ADMIN
        if (!isAdmin || proyecto.getPublicado() == null) {
            proyecto.setPublicado(false);
        }

        // Llenar los campos de auditoría que requieren información del contexto de la solicitud
        setAuditFields(proyecto);

        // 6. Guardar los cambios y convertir a DTO de respuesta
        proyecto = proyectoRepository.save(proyecto);
        return proyectoMapper.convertToDTO(proyecto);
    }

    @Transactional
    public ProyectoResponseDTO cambiarEstadoPublicacion(Long proyectopk, ProyectoPublicacionDTO publicacionDTO) {
        Proyecto proyecto = proyectoRepository.findById(proyectopk)
                .orElseThrow(() -> new RuntimeException("Proyecto no encontrado: " + proyectopk));

        if (publicacionDTO.getXinnovacion() != null) {
            proyecto.setXinnovacion(publicacionDTO.getXinnovacion());
        }
        if (publicacionDTO.getXimpacto() != null) {
            proyecto.setXimpacto(publicacionDTO.getXimpacto());
        }
        if (publicacionDTO.getXsostenibilidad() != null) {
            proyecto.setXsostenibilidad(publicacionDTO.getXsostenibilidad());
        }
        if (publicacionDTO.getXreplicabilidad() != null) {
            proyecto.setXreplicabilidad(publicacionDTO.getXreplicabilidad());
        }
        if (publicacionDTO.getXconceptoEval() != null) {
            proyecto.setXconceptoEval(publicacionDTO.getXconceptoEval());
        }
        if (publicacionDTO.getXdescripEval() != null) {
            proyecto.setXdescripEval(publicacionDTO.getXdescripEval());
        }
        if (publicacionDTO.getPersonalIds() != null) {
            proyecto.setPersonal(findAndGetEntitiesByIds(publicacionDTO.getPersonalIds(), personalRepository, "Personal"));
        }

        proyecto.setNpeso(calculateNpeso(proyecto));
        proyecto.setPublicado(Boolean.TRUE.equals(publicacionDTO.getPublicado()));

        setAuditFields(proyecto);
        proyecto = proyectoRepository.save(proyecto);
        return proyectoMapper.convertToDTO(proyecto);
    }

    @Transactional
    public void deleteProyecto(Long proyectopk) {
        proyectoRepository.deleteById(proyectopk);
    }
}
