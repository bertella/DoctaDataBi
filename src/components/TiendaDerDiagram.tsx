interface DerField {
  name: string;
  key?: 'PK' | 'FK' | 'UQ';
}

interface DerEntity {
  id: string;
  title: string;
  headerBg: string;
  x: number;
  y: number;
  width: number;
  fields: DerField[];
}

const ENTITY_HEADER_HEIGHT = 36;
const FIELD_ROW_HEIGHT = 24;
const ENTITY_PAD_BOTTOM = 10;

function getEntityHeight(entity: DerEntity): number {
  return ENTITY_HEADER_HEIGHT + entity.fields.length * FIELD_ROW_HEIGHT + ENTITY_PAD_BOTTOM;
}

const ENTITIES: DerEntity[] = [
  {
    id: 'categorias',
    title: 'categorias',
    headerBg: '#0A66C2',
    x: 40,
    y: 44,
    width: 210,
    fields: [
      { name: 'id', key: 'PK' },
      { name: 'nombre' },
      { name: 'categoria_padre_id', key: 'FK' },
    ],
  },
  {
    id: 'productos',
    title: 'productos',
    headerBg: '#0A66C2',
    x: 340,
    y: 32,
    width: 210,
    fields: [
      { name: 'id', key: 'PK' },
      { name: 'nombre' },
      { name: 'precio' },
      { name: 'stock' },
      { name: 'categoria_id', key: 'FK' },
    ],
  },
  {
    id: 'etiquetas_producto',
    title: 'etiquetas_producto',
    headerBg: '#057642',
    x: 650,
    y: 44,
    width: 220,
    fields: [
      { name: 'producto_id', key: 'FK' },
      { name: 'etiqueta' },
    ],
  },
  {
    id: 'resenas',
    title: 'resenas',
    headerBg: '#334155',
    x: 650,
    y: 228,
    width: 220,
    fields: [
      { name: 'id', key: 'PK' },
      { name: 'producto_id', key: 'FK' },
      { name: 'cliente_id', key: 'FK' },
      { name: 'puntuacion (1-5)' },
      { name: 'comentario' },
    ],
  },
  {
    id: 'detalle_pedidos',
    title: 'detalle_pedidos',
    headerBg: '#057642',
    x: 340,
    y: 256,
    width: 210,
    fields: [
      { name: 'id', key: 'PK' },
      { name: 'pedido_id', key: 'FK' },
      { name: 'producto_id', key: 'FK' },
      { name: 'cantidad' },
      { name: 'precio_unitario' },
    ],
  },
  {
    id: 'clientes',
    title: 'clientes',
    headerBg: '#0F172A',
    x: 40,
    y: 250,
    width: 210,
    fields: [
      { name: 'id', key: 'PK' },
      { name: 'nombre' },
      { name: 'email', key: 'UQ' },
      { name: 'telefono' },
      { name: 'direccion' },
    ],
  },
  {
    id: 'pedidos',
    title: 'pedidos',
    headerBg: '#0F172A',
    x: 340,
    y: 486,
    width: 210,
    fields: [
      { name: 'id', key: 'PK' },
      { name: 'cliente_id', key: 'FK' },
      { name: 'empleado_id', key: 'FK' },
      { name: 'fecha' },
      { name: 'estado' },
      { name: 'total' },
    ],
  },
  {
    id: 'empleados',
    title: 'empleados',
    headerBg: '#0F172A',
    x: 650,
    y: 492,
    width: 220,
    fields: [
      { name: 'id', key: 'PK' },
      { name: 'nombre' },
      { name: 'supervisor_id', key: 'FK' },
    ],
  },
];

function CardinalityBadge({
  x,
  y,
  label,
}: {
  x: number;
  y: number;
  label: string;
}) {
  return (
    <g>
      <rect
        x={x - 16}
        y={y - 10}
        width={32}
        height={20}
        rx={4}
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth={1}
      />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fontSize={11}
        fontWeight={700}
        fill="#0F172A"
        fontFamily="IBM Plex Mono, ui-monospace, monospace"
      >
        {label}
      </text>
    </g>
  );
}

export function TiendaDerDiagram() {
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-[#E0DFDC] bg-[#FAF9F7] p-3 sm:p-5">
        <svg
          viewBox="0 0 920 715"
          role="img"
          aria-label="Diagrama Entidad-Relación de la base de datos tienda_mysql con sus 8 tablas y relaciones"
          className="h-auto w-full min-w-[760px]"
        >
          <defs>
            <pattern
              id="der-dot-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1" cy="1" r="1" fill="#E2E0DB" />
            </pattern>
            <marker
              id="der-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#475569" />
            </marker>
          </defs>

          <rect width="920" height="715" rx="8" fill="url(#der-dot-grid)" />

          {/* Relationship lines (drawn underneath entity boxes) */}
          <g fill="none" stroke="#475569" strokeWidth={2} strokeLinejoin="round">
            {/* categorias self-reference (padre/subcategoría) */}
            <path d="M 90 44 L 90 18 L 210 18 L 210 44" />
            <text
              x={150}
              y={13}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={600}
              fill="#0A66C2"
              fontFamily="DM Sans, system-ui, sans-serif"
            >
              padre / subcategoría
            </text>

            {/* categorias -> productos (1:N) */}
            <path d="M 250 106 L 340 106" />

            {/* productos -> etiquetas_producto (1:N / etiquetas libres) */}
            <path d="M 550 96 L 650 96" />

            {/* productos -> detalle_pedidos (1:N) */}
            <path d="M 445 198 L 445 256" />

            {/* pedidos -> detalle_pedidos (1:N) */}
            <path d="M 445 486 L 445 422" />

            {/* productos -> resenas (1:N) */}
            <path d="M 550 154 L 600 154 L 600 300 L 650 300" />

            {/* clientes -> resenas (1:N) */}
            <path d="M 145 416 L 145 462 L 622 462 L 622 332 L 650 332" />

            {/* clientes -> pedidos (1:N) */}
            <path d="M 110 416 L 110 572 L 340 572" />

            {/* empleados -> pedidos (1:N) */}
            <path d="M 650 568 L 550 568" />

            {/* empleados self-reference (supervisor) */}
            <path d="M 705 610 L 705 648 L 820 648 L 820 610" />
            <text
              x={762}
              y={668}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={600}
              fill="#0F172A"
              fontFamily="DM Sans, system-ui, sans-serif"
            >
              supervisor / subordinados
            </text>
          </g>

          {/* Cardinality badges */}
          <CardinalityBadge x={295} y={106} label="1:N" />
          <CardinalityBadge x={600} y={96} label="N:M" />
          <CardinalityBadge x={445} y={227} label="1:N" />
          <CardinalityBadge x={445} y={438} label="1:N" />
          <CardinalityBadge x={600} y={228} label="1:N" />
          <CardinalityBadge x={580} y={462} label="1:N" />
          <CardinalityBadge x={225} y={572} label="1:N" />
          <CardinalityBadge x={600} y={568} label="1:N" />

          {/* Entity boxes */}
          {ENTITIES.map((entity) => {
            const boxHeight = getEntityHeight(entity);
            return (
              <g key={entity.id}>
                {/* Subtle shadow */}
                <rect
                  x={entity.x + 2}
                  y={entity.y + 3}
                  width={entity.width}
                  height={boxHeight}
                  rx={8}
                  fill="#0F172A"
                  opacity={0.07}
                />

                {/* Card body */}
                <rect
                  x={entity.x}
                  y={entity.y}
                  width={entity.width}
                  height={boxHeight}
                  rx={8}
                  fill="#FFFFFF"
                  stroke="#CBD5E1"
                  strokeWidth={1.5}
                />

                {/* Header band */}
                <path
                  d={`M ${entity.x} ${entity.y + 8} Q ${entity.x} ${entity.y} ${entity.x + 8} ${entity.y} L ${entity.x + entity.width - 8} ${entity.y} Q ${entity.x + entity.width} ${entity.y} ${entity.x + entity.width} ${entity.y + 8} L ${entity.x + entity.width} ${entity.y + ENTITY_HEADER_HEIGHT} L ${entity.x} ${entity.y + ENTITY_HEADER_HEIGHT} Z`}
                  fill={entity.headerBg}
                />

                {/* Table title */}
                <text
                  x={entity.x + 12}
                  y={entity.y + 23}
                  fontSize={13.5}
                  fontWeight={700}
                  fill="#FFFFFF"
                  fontFamily="IBM Plex Mono, ui-monospace, monospace"
                >
                  {entity.title}
                </text>

                {/* Fields */}
                {entity.fields.map((field, idx) => {
                  const rowY =
                    entity.y +
                    ENTITY_HEADER_HEIGHT +
                    idx * FIELD_ROW_HEIGHT +
                    17;
                  return (
                    <g key={field.name}>
                      {idx > 0 && (
                        <line
                          x1={entity.x + 1}
                          y1={rowY - 17}
                          x2={entity.x + entity.width - 1}
                          y2={rowY - 17}
                          stroke="#F1F5F9"
                          strokeWidth={1}
                        />
                      )}
                      <text
                        x={entity.x + 12}
                        y={rowY}
                        fontSize={12.5}
                        fill="#1E293B"
                        fontFamily="IBM Plex Mono, ui-monospace, monospace"
                      >
                        {field.name}
                      </text>
                      {field.key && (
                        <text
                          x={entity.x + entity.width - 12}
                          y={rowY}
                          textAnchor="end"
                          fontSize={10.5}
                          fontWeight={700}
                          fill={
                            field.key === 'PK'
                              ? '#0A66C2'
                              : field.key === 'UQ'
                                ? '#057642'
                                : '#64748B'
                          }
                          fontFamily="IBM Plex Mono, ui-monospace, monospace"
                        >
                          {field.key}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Clean legend */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-sm text-[#4B4B4B]">
        <span>
          <span className="font-mono font-bold text-[#0A66C2]">PK</span> Clave primaria
        </span>
        <span>
          <span className="font-mono font-bold text-[#64748B]">FK</span> Clave foránea
        </span>
        <span>
          <span className="font-mono font-bold text-[#057642]">UQ</span> Valor único
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#0A66C2]" /> Catálogo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#0F172A]" /> Operación y personas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#057642]" /> Intermedias N:M
        </span>
      </div>
    </div>
  );
}
