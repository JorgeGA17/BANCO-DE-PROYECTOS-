package com.sisgestion_back.sigestion_back.model.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProyectoPublicacionDTO {

    @NotNull(message = "El campo publicado es requerido")
    private Boolean publicado;

    @Positive(message = "La calificación de innovación debe ser un número positivo")
    private Integer xinnovacion;

    @Positive(message = "La calificación de impacto debe ser un número positivo")
    private Integer ximpacto;

    @Positive(message = "La calificación de sostenibilidad debe ser un número positivo")
    private Integer xsostenibilidad;

    @Positive(message = "La calificación de replicabilidad debe ser un número positivo")
    private Integer xreplicabilidad;

    private String xconceptoEval;

    private String xdescripEval;

    private List<Long> personalIds;
}
