--
-- PostgreSQL database dump
--

\restrict HihANvFYqceng96mpKsBsIZOKwVICGbvGIiSmU4ndWe0WvHkFKppY9dcAEelCup

-- Dumped from database version 17.12 (82f091e)
-- Dumped by pg_dump version 18.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activation (
    id integer NOT NULL,
    activated boolean DEFAULT true NOT NULL,
    plan text DEFAULT 'premium'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: activation_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.activation_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: activation_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.activation_id_seq OWNED BY public.activation.id;


--
-- Name: admin_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_payments (
    id integer NOT NULL,
    user_id integer,
    plan_name text DEFAULT 'Básico'::text,
    amount numeric DEFAULT 0,
    currency text DEFAULT 'BOB'::text,
    payment_method text DEFAULT 'QR'::text,
    status text DEFAULT 'approved'::text,
    note text DEFAULT ''::text,
    billing_cycle text DEFAULT 'monthly'::text,
    request_id integer,
    user_email text DEFAULT ''::text,
    business_name text DEFAULT ''::text,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: admin_payments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.admin_payments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: admin_payments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.admin_payments_id_seq OWNED BY public.admin_payments.id;


--
-- Name: app_users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.app_users (
    id integer NOT NULL,
    email text NOT NULL,
    first_name text NOT NULL,
    last_name text,
    second_last_name text,
    birth_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    business_name text DEFAULT ''::text,
    business_type text DEFAULT ''::text,
    password_hash text,
    role text DEFAULT 'owner'::text,
    account_status text DEFAULT 'active'::text,
    last_active_at timestamp with time zone DEFAULT now(),
    plan_name text DEFAULT 'Prueba Gratis'::text,
    plan_code text DEFAULT 'trial'::text,
    subscription_status text DEFAULT 'trial'::text,
    billing_cycle text DEFAULT 'monthly'::text,
    trial_ends_at timestamp with time zone,
    plan_expires_at timestamp with time zone,
    max_branches integer DEFAULT 1
);


--
-- Name: app_users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.app_users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: app_users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.app_users_id_seq OWNED BY public.app_users.id;


--
-- Name: arqueos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.arqueos (
    id integer NOT NULL,
    user_id integer NOT NULL,
    fecha text NOT NULL,
    hora_apertura text DEFAULT '--:--'::text NOT NULL,
    hora_cierre text,
    empleado_nombre text,
    monto_inicial numeric(10,2) DEFAULT 0 NOT NULL,
    ventas_efectivo numeric(10,2) DEFAULT 0 NOT NULL,
    efectivo_sistema numeric(10,2) DEFAULT 0 NOT NULL,
    efectivo_esperado numeric(10,2) DEFAULT 0 NOT NULL,
    efectivo_declarado numeric(10,2) DEFAULT 0 NOT NULL,
    qr_sistema numeric(10,2) DEFAULT 0 NOT NULL,
    tarjeta_sistema numeric(10,2) DEFAULT 0 NOT NULL,
    diferencia numeric(10,2) DEFAULT 0 NOT NULL,
    nota text DEFAULT ''::text NOT NULL,
    productos_vendidos jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: arqueos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.arqueos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: arqueos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.arqueos_id_seq OWNED BY public.arqueos.id;


--
-- Name: auth_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_sessions (
    token text NOT NULL,
    user_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL
);


--
-- Name: caja_sesiones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.caja_sesiones (
    user_id integer NOT NULL,
    session_data jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id integer NOT NULL,
    user_id integer NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.categories_id_seq OWNED BY public.categories.id;


--
-- Name: compra_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.compra_items (
    id integer NOT NULL,
    compra_id integer NOT NULL,
    insumo_id text,
    insumo_nombre text NOT NULL,
    unidad text DEFAULT 'unidad'::text,
    cantidad numeric(12,2) DEFAULT 0 NOT NULL,
    precio_unit numeric(10,2) DEFAULT 0 NOT NULL,
    subtotal numeric(10,2) DEFAULT 0 NOT NULL
);


--
-- Name: compra_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.compra_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: compra_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.compra_items_id_seq OWNED BY public.compra_items.id;


--
-- Name: compras; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.compras (
    id integer NOT NULL,
    user_id integer NOT NULL,
    proveedor text DEFAULT ''::text NOT NULL,
    fecha text,
    total numeric(10,2) DEFAULT 0 NOT NULL,
    nota text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: compras_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.compras_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: compras_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.compras_id_seq OWNED BY public.compras.id;


--
-- Name: email_codes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_codes (
    id integer NOT NULL,
    email text NOT NULL,
    code text NOT NULL,
    purpose text DEFAULT 'signin'::text NOT NULL,
    register_token text,
    used boolean DEFAULT false NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    failed_attempts integer DEFAULT 0
);


--
-- Name: email_codes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.email_codes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: email_codes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.email_codes_id_seq OWNED BY public.email_codes.id;


--
-- Name: empleados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.empleados (
    id integer NOT NULL,
    user_id integer NOT NULL,
    nombre text NOT NULL,
    rol text DEFAULT 'mesero'::text NOT NULL,
    pin text,
    activo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: empleados_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.empleados_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: empleados_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.empleados_id_seq OWNED BY public.empleados.id;


--
-- Name: gastos_operativos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gastos_operativos (
    id integer NOT NULL,
    user_id integer NOT NULL,
    descripcion text NOT NULL,
    categoria text DEFAULT 'General'::text NOT NULL,
    monto numeric(10,2) DEFAULT 0 NOT NULL,
    fecha text DEFAULT to_char(now(), 'YYYY-MM-DD'::text) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: gastos_operativos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gastos_operativos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gastos_operativos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gastos_operativos_id_seq OWNED BY public.gastos_operativos.id;


--
-- Name: insumos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.insumos (
    id integer NOT NULL,
    user_id integer NOT NULL,
    nombre text NOT NULL,
    unidad text DEFAULT 'unidad'::text NOT NULL,
    costo_unitario numeric(10,2) DEFAULT 0 NOT NULL,
    stock_actual numeric(12,2) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: insumos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.insumos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: insumos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.insumos_id_seq OWNED BY public.insumos.id;


--
-- Name: inventory_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inventory_log (
    id integer NOT NULL,
    user_id integer NOT NULL,
    action text NOT NULL,
    product_id text,
    product_name text,
    old_stock numeric(12,2),
    new_stock numeric(12,2),
    old_price numeric(10,2),
    new_price numeric(10,2),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: inventory_log_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.inventory_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: inventory_log_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.inventory_log_id_seq OWNED BY public.inventory_log.id;


--
-- Name: mesas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mesas (
    id integer NOT NULL,
    user_id integer NOT NULL,
    nombre text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: mesas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mesas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mesas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mesas_id_seq OWNED BY public.mesas.id;


--
-- Name: pedido_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pedido_items (
    id integer NOT NULL,
    pedido_id integer NOT NULL,
    product_id text,
    nombre text NOT NULL,
    precio numeric(10,2) DEFAULT 0 NOT NULL,
    cantidad integer DEFAULT 1 NOT NULL,
    subtotal numeric(10,2) DEFAULT 0 NOT NULL
);


--
-- Name: pedido_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pedido_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pedido_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pedido_items_id_seq OWNED BY public.pedido_items.id;


--
-- Name: pedido_secuencias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pedido_secuencias (
    user_id integer NOT NULL,
    ultimo_numero integer DEFAULT 0 NOT NULL
);


--
-- Name: pedidos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pedidos (
    id integer NOT NULL,
    user_id integer NOT NULL,
    numero_pedido integer,
    tipo text DEFAULT 'mostrador'::text NOT NULL,
    mesa_id integer,
    mesa_nombre text,
    repartidor_id integer,
    repartidor_nombre text,
    numero_cliente text,
    nota text,
    pago text DEFAULT 'efectivo'::text NOT NULL,
    total numeric(10,2) DEFAULT 0 NOT NULL,
    estado text DEFAULT 'pagado'::text NOT NULL,
    enviar_cocina boolean DEFAULT true NOT NULL,
    cocina_estado text DEFAULT 'pendiente'::text NOT NULL,
    cocina_procesando_at timestamp with time zone,
    cocina_entregado_at timestamp with time zone,
    cocina_no_entregado_at timestamp with time zone,
    cocina_motivo text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: pedidos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pedidos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pedidos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pedidos_id_seq OWNED BY public.pedidos.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id integer NOT NULL,
    user_id integer NOT NULL,
    name text NOT NULL,
    price numeric(10,2) DEFAULT 0 NOT NULL,
    stock integer DEFAULT 0 NOT NULL,
    min_stock integer DEFAULT 5 NOT NULL,
    category_id integer,
    image_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: products_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.products_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.products_id_seq OWNED BY public.products.id;


--
-- Name: receipt_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.receipt_settings (
    id integer NOT NULL,
    user_id integer NOT NULL,
    tipo text DEFAULT 'cliente'::text NOT NULL,
    nombre_negocio text DEFAULT ''::text NOT NULL,
    slogan text DEFAULT ''::text NOT NULL,
    direccion text DEFAULT ''::text NOT NULL,
    telefono text DEFAULT ''::text NOT NULL,
    footer_texto text DEFAULT 'Gracias por su preferencia'::text NOT NULL,
    mostrar_fecha boolean DEFAULT true,
    mostrar_logo boolean DEFAULT false,
    mostrar_nota boolean DEFAULT true,
    mostrar_pago boolean DEFAULT true,
    mostrar_mesa boolean DEFAULT true,
    mostrar_repartidor boolean DEFAULT true,
    mostrar_numero_cliente boolean DEFAULT true,
    mostrar_total boolean DEFAULT true,
    logo_url text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    ancho_papel text DEFAULT '80mm'::text
);


--
-- Name: receipt_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.receipt_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: receipt_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.receipt_settings_id_seq OWNED BY public.receipt_settings.id;


--
-- Name: receta_ingredientes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.receta_ingredientes (
    id integer NOT NULL,
    receta_id integer NOT NULL,
    insumo_id text,
    insumo_nombre text NOT NULL,
    unidad text DEFAULT 'unidad'::text,
    cantidad numeric(12,2) DEFAULT 0 NOT NULL,
    costo_linea numeric(10,2) DEFAULT 0 NOT NULL
);


--
-- Name: receta_ingredientes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.receta_ingredientes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: receta_ingredientes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.receta_ingredientes_id_seq OWNED BY public.receta_ingredientes.id;


--
-- Name: recetas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recetas (
    id integer NOT NULL,
    user_id integer NOT NULL,
    product_id text,
    product_nombre text NOT NULL,
    precio_venta numeric(10,2) DEFAULT 0 NOT NULL,
    costo_calculado numeric(10,2) DEFAULT 0 NOT NULL,
    margen_ganancia numeric(10,2) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: recetas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.recetas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: recetas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.recetas_id_seq OWNED BY public.recetas.id;


--
-- Name: repartidores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.repartidores (
    id integer NOT NULL,
    user_id integer NOT NULL,
    nombre text NOT NULL,
    telefono text,
    placa text,
    activo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: repartidores_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.repartidores_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: repartidores_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.repartidores_id_seq OWNED BY public.repartidores.id;


--
-- Name: saas_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.saas_plans (
    id integer NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text DEFAULT ''::text,
    price_monthly numeric DEFAULT 0,
    price_annual numeric DEFAULT 0,
    max_branches integer DEFAULT 1,
    features text DEFAULT '[]'::text,
    is_highlighted boolean DEFAULT false,
    is_active boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: saas_plans_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.saas_plans_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: saas_plans_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.saas_plans_id_seq OWNED BY public.saas_plans.id;


--
-- Name: saas_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.saas_settings (
    id integer DEFAULT 1 NOT NULL,
    default_trial_days integer DEFAULT 14,
    trial_enabled boolean DEFAULT true,
    payment_qr_url text DEFAULT ''::text,
    payment_bank_info text DEFAULT ''::text,
    whatsapp_support text DEFAULT 'https://wa.me/59100000000'::text,
    currency_symbol text DEFAULT 'Bs.'::text,
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: subscription_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_requests (
    id integer NOT NULL,
    user_id integer NOT NULL,
    plan_id integer,
    plan_code text DEFAULT ''::text,
    plan_name text DEFAULT ''::text,
    billing_cycle text DEFAULT 'monthly'::text,
    amount numeric DEFAULT 0,
    payment_method text DEFAULT 'QR'::text,
    receipt_image text DEFAULT ''::text,
    user_note text DEFAULT ''::text,
    status text DEFAULT 'pending'::text,
    admin_note text DEFAULT ''::text,
    reviewed_by integer,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: subscription_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.subscription_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: subscription_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.subscription_requests_id_seq OWNED BY public.subscription_requests.id;


--
-- Name: turnos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.turnos (
    id integer NOT NULL,
    user_id integer NOT NULL,
    empleado_id integer NOT NULL,
    dias text,
    hora_inicio text,
    hora_fin text,
    area text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: turnos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.turnos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: turnos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.turnos_id_seq OWNED BY public.turnos.id;


--
-- Name: user_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_settings (
    id integer NOT NULL,
    user_id integer NOT NULL,
    currency_code text DEFAULT 'BOB'::text NOT NULL,
    country text DEFAULT 'bo'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_settings_id_seq OWNED BY public.user_settings.id;


--
-- Name: activation id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activation ALTER COLUMN id SET DEFAULT nextval('public.activation_id_seq'::regclass);


--
-- Name: admin_payments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_payments ALTER COLUMN id SET DEFAULT nextval('public.admin_payments_id_seq'::regclass);


--
-- Name: app_users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_users ALTER COLUMN id SET DEFAULT nextval('public.app_users_id_seq'::regclass);


--
-- Name: arqueos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.arqueos ALTER COLUMN id SET DEFAULT nextval('public.arqueos_id_seq'::regclass);


--
-- Name: categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories ALTER COLUMN id SET DEFAULT nextval('public.categories_id_seq'::regclass);


--
-- Name: compra_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compra_items ALTER COLUMN id SET DEFAULT nextval('public.compra_items_id_seq'::regclass);


--
-- Name: compras id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compras ALTER COLUMN id SET DEFAULT nextval('public.compras_id_seq'::regclass);


--
-- Name: email_codes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_codes ALTER COLUMN id SET DEFAULT nextval('public.email_codes_id_seq'::regclass);


--
-- Name: empleados id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.empleados ALTER COLUMN id SET DEFAULT nextval('public.empleados_id_seq'::regclass);


--
-- Name: gastos_operativos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operativos ALTER COLUMN id SET DEFAULT nextval('public.gastos_operativos_id_seq'::regclass);


--
-- Name: insumos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.insumos ALTER COLUMN id SET DEFAULT nextval('public.insumos_id_seq'::regclass);


--
-- Name: inventory_log id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_log ALTER COLUMN id SET DEFAULT nextval('public.inventory_log_id_seq'::regclass);


--
-- Name: mesas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mesas ALTER COLUMN id SET DEFAULT nextval('public.mesas_id_seq'::regclass);


--
-- Name: pedido_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedido_items ALTER COLUMN id SET DEFAULT nextval('public.pedido_items_id_seq'::regclass);


--
-- Name: pedidos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedidos ALTER COLUMN id SET DEFAULT nextval('public.pedidos_id_seq'::regclass);


--
-- Name: products id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq'::regclass);


--
-- Name: receipt_settings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.receipt_settings ALTER COLUMN id SET DEFAULT nextval('public.receipt_settings_id_seq'::regclass);


--
-- Name: receta_ingredientes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.receta_ingredientes ALTER COLUMN id SET DEFAULT nextval('public.receta_ingredientes_id_seq'::regclass);


--
-- Name: recetas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recetas ALTER COLUMN id SET DEFAULT nextval('public.recetas_id_seq'::regclass);


--
-- Name: repartidores id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repartidores ALTER COLUMN id SET DEFAULT nextval('public.repartidores_id_seq'::regclass);


--
-- Name: saas_plans id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saas_plans ALTER COLUMN id SET DEFAULT nextval('public.saas_plans_id_seq'::regclass);


--
-- Name: subscription_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_requests ALTER COLUMN id SET DEFAULT nextval('public.subscription_requests_id_seq'::regclass);


--
-- Name: turnos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.turnos ALTER COLUMN id SET DEFAULT nextval('public.turnos_id_seq'::regclass);


--
-- Name: user_settings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_settings ALTER COLUMN id SET DEFAULT nextval('public.user_settings_id_seq'::regclass);


--
-- Data for Name: activation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.activation (id, activated, plan, updated_at) FROM stdin;
1	t	premium	2026-10-26 00:46:06.807562+00
\.


--
-- Data for Name: admin_payments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.admin_payments (id, user_id, plan_name, amount, currency, payment_method, status, note, billing_cycle, request_id, user_email, business_name, created_at) FROM stdin;
\.


--
-- Data for Name: app_users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.app_users (id, email, first_name, last_name, second_last_name, birth_date, created_at, business_name, business_type, password_hash, role, account_status, last_active_at, plan_name, plan_code, subscription_status, billing_cycle, trial_ends_at, plan_expires_at, max_branches) FROM stdin;
1	arturoolorio82@gmail.com	kalu	guerra	lopez	1998-12-18	2026-10-25 07:25:57.025677+00			\N	owner	active	2026-11-26 02:25:48.212995+00	Prueba Gratis	trial	trial	monthly	\N	\N	1
\.


--
-- Data for Name: arqueos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.arqueos (id, user_id, fecha, hora_apertura, hora_cierre, empleado_nombre, monto_inicial, ventas_efectivo, efectivo_sistema, efectivo_esperado, efectivo_declarado, qr_sistema, tarjeta_sistema, diferencia, nota, productos_vendidos, created_at) FROM stdin;
\.


--
-- Data for Name: auth_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auth_sessions (token, user_id, created_at, expires_at) FROM stdin;
5b167f3321a1184038d620a5907a4a4d3d57a4f05f2a01730f78a80697d22078	1	2026-10-26 19:43:25.300105+00	2026-11-25 19:43:25.074+00
\.


--
-- Data for Name: caja_sesiones; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.caja_sesiones (user_id, session_data, updated_at) FROM stdin;
\.


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.categories (id, user_id, name, created_at) FROM stdin;
\.


--
-- Data for Name: compra_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.compra_items (id, compra_id, insumo_id, insumo_nombre, unidad, cantidad, precio_unit, subtotal) FROM stdin;
\.


--
-- Data for Name: compras; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.compras (id, user_id, proveedor, fecha, total, nota, created_at) FROM stdin;
\.


--
-- Data for Name: email_codes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.email_codes (id, email, code, purpose, register_token, used, expires_at, created_at, failed_attempts) FROM stdin;
1	nicanorolorio82@gmail.com	848441	register	mvlvmbj8qzib2sa9pn	f	2026-10-24 04:21:01.7+00	2026-10-24 04:06:01.830206+00	0
2	nicog6277@gmail.com	869654	register	mvlvnnthrdxp7hluwm	f	2026-10-24 04:22:04.277+00	2026-10-24 04:07:04.328083+00	0
3	nicog6277@gmail.com	747621	register	mvlxjxrqst12zmse16	f	2026-10-24 05:15:09.782+00	2026-10-24 05:00:09.82704+00	0
4	nicanorolorio82@gmail.com	573637	register	mvlxk8si12ojo1er8p	f	2026-10-24 05:15:24.066+00	2026-10-24 05:00:24.135911+00	0
5	nicanorolorio82@gmail.com	626912	register	mvlxpvf2r135ijt1of	f	2026-10-24 05:19:46.67+00	2026-10-24 05:04:46.724194+00	0
6	arturoolorio82@gmail.com	634928	register	mvlxqq9ghg3etjeqo1	f	2026-10-24 05:20:26.644+00	2026-10-24 05:05:26.693553+00	0
7	nicolasolorio82@gmail.com	309284	register	mvlxrcvdqlm0d92tz1	f	2026-10-24 05:20:55.945+00	2026-10-24 05:05:55.985534+00	0
8	kevin320188@gmail.com	143171	register	mvly0jmv4vwmoou8gm	f	2026-10-24 05:28:04.615+00	2026-10-24 05:13:04.648836+00	0
9	nicanorolorio82@gmail.com	649778	register	mvly6eglgm50lg0sou	f	2026-10-24 05:32:37.845+00	2026-10-24 05:17:37.927785+00	0
10	nicanorolorio823@gmail.com	435435	signin	\N	f	2026-10-25 01:32:04.891+00	2026-10-25 01:17:05.056938+00	0
11	nicanorolorio823@gmail.com	464784	register	mvn52lo8awor67si6y	f	2026-10-25 01:33:24.056+00	2026-10-25 01:18:24.224681+00	0
12	nicanorolorio82@gmail.com	875561	signin	\N	f	2026-10-25 01:40:34.828+00	2026-10-25 01:25:35.002751+00	0
13	nicanorolorio82@gmail.com	821209	signin	\N	f	2026-10-25 02:23:27.931+00	2026-10-25 02:08:28.153189+00	0
14	nicanorolorio82@gmail.com	206842	register	mvngxsamccl6r84fwf	f	2026-10-25 06:55:34.75+00	2026-10-25 06:50:34.868719+00	0
15	nicanorolorio82@gmail.com	017808	register	mvngz4gr46iul0exbe	f	2026-10-25 06:56:37.179+00	2026-10-25 06:51:37.296311+00	0
16	nicanorolorio82@gmail.com	459351	register	mvnhh5yfvcqnz9mjkj	f	2026-10-25 07:10:38.918+00	2026-10-25 07:05:39.032826+00	0
17	nicanorolorio82@gmail.com	271402	register	mvnhim69zvbfi2lqnq	f	2026-10-25 07:11:46.593+00	2026-10-25 07:06:46.706779+00	0
18	arturoolorio82@gmail.com	667189	register	mvni6bvtrtejcxlmim	t	2026-10-25 07:30:13.001+00	2026-10-25 07:25:13.088328+00	0
19	arturoolorio82@gmail.com	564423	signin	\N	t	2026-10-25 07:31:24.686+00	2026-10-25 07:26:24.772446+00	0
20	arturoolorio82@gmail.com	741552	signin	\N	t	2026-10-26 00:57:51.749+00	2026-10-26 00:52:51.786024+00	0
21	arturoolorio82@gmail.com	499584	signin	\N	t	2026-10-26 02:10:27.275+00	2026-10-26 02:05:27.313136+00	0
22	arturoolorio82@gmail.com	053962	signin	\N	t	2026-10-26 19:48:11.745+00	2026-10-26 19:43:11.973282+00	0
\.


--
-- Data for Name: empleados; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.empleados (id, user_id, nombre, rol, pin, activo, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: gastos_operativos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gastos_operativos (id, user_id, descripcion, categoria, monto, fecha, created_at) FROM stdin;
\.


--
-- Data for Name: insumos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.insumos (id, user_id, nombre, unidad, costo_unitario, stock_actual, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: inventory_log; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inventory_log (id, user_id, action, product_id, product_name, old_stock, new_stock, old_price, new_price, created_at) FROM stdin;
\.


--
-- Data for Name: mesas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mesas (id, user_id, nombre, created_at) FROM stdin;
\.


--
-- Data for Name: pedido_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pedido_items (id, pedido_id, product_id, nombre, precio, cantidad, subtotal) FROM stdin;
\.


--
-- Data for Name: pedido_secuencias; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pedido_secuencias (user_id, ultimo_numero) FROM stdin;
\.


--
-- Data for Name: pedidos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pedidos (id, user_id, numero_pedido, tipo, mesa_id, mesa_nombre, repartidor_id, repartidor_nombre, numero_cliente, nota, pago, total, estado, enviar_cocina, cocina_estado, cocina_procesando_at, cocina_entregado_at, cocina_no_entregado_at, cocina_motivo, created_at) FROM stdin;
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.products (id, user_id, name, price, stock, min_stock, category_id, image_url, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: receipt_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.receipt_settings (id, user_id, tipo, nombre_negocio, slogan, direccion, telefono, footer_texto, mostrar_fecha, mostrar_logo, mostrar_nota, mostrar_pago, mostrar_mesa, mostrar_repartidor, mostrar_numero_cliente, mostrar_total, logo_url, updated_at, ancho_papel) FROM stdin;
\.


--
-- Data for Name: receta_ingredientes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.receta_ingredientes (id, receta_id, insumo_id, insumo_nombre, unidad, cantidad, costo_linea) FROM stdin;
\.


--
-- Data for Name: recetas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recetas (id, user_id, product_id, product_nombre, precio_venta, costo_calculado, margen_ganancia, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: repartidores; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.repartidores (id, user_id, nombre, telefono, placa, activo, created_at) FROM stdin;
\.


--
-- Data for Name: saas_plans; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.saas_plans (id, code, name, description, price_monthly, price_annual, max_branches, features, is_highlighted, is_active, sort_order, created_at, updated_at) FROM stdin;
1	emprendedor	Plan Emprendedor	Ideal para negocios que inician con 1 punto de venta.	79	790	1	["1 tienda o punto de venta","Ventas rápidas con efectivo y QR","Inventario en tiempo real","Recibos térmicos 58 mm y 80 mm","Cierre de caja diario"]	f	t	1	2026-11-26 02:25:49.240397+00	2026-11-26 02:25:49.240397+00
2	profesional	Plan Profesional	Control completo de ventas, cocina, compras, recetas y personal.	129	1290	1	["1 tienda con todos los módulos de tu rubro","Monitor de cocina y pedidos delivery","Compras por caja, basqueta y costeo de recetas","Personal con PIN de 4 dígitos y turnos","Auditoría de inventario y finanzas avanzadas"]	t	t	2	2026-11-26 02:25:49.240397+00	2026-11-26 02:25:49.240397+00
3	multisucursal	Plan Multi-Sucursal	Controla hasta 8 tiendas desde una sola cuenta de administrador.	299	2990	8	["Hasta 8 tiendas bajo un mismo dueño","Panel unificado por sucursal","Todos los módulos del Plan Profesional","Reportes globales consolidados","Soporte prioritario directo"]	f	t	3	2026-11-26 02:25:49.240397+00	2026-11-26 02:25:49.240397+00
\.


--
-- Data for Name: saas_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.saas_settings (id, default_trial_days, trial_enabled, payment_qr_url, payment_bank_info, whatsapp_support, currency_symbol, updated_at) FROM stdin;
1	14	t			https://wa.me/59100000000	Bs.	2026-11-26 02:25:48.987079+00
\.


--
-- Data for Name: subscription_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.subscription_requests (id, user_id, plan_id, plan_code, plan_name, billing_cycle, amount, payment_method, receipt_image, user_note, status, admin_note, reviewed_by, reviewed_at, created_at) FROM stdin;
\.


--
-- Data for Name: turnos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.turnos (id, user_id, empleado_id, dias, hora_inicio, hora_fin, area, created_at) FROM stdin;
\.


--
-- Data for Name: user_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_settings (id, user_id, currency_code, country, updated_at) FROM stdin;
\.


--
-- Name: activation_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.activation_id_seq', 1, true);


--
-- Name: admin_payments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.admin_payments_id_seq', 1, false);


--
-- Name: app_users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.app_users_id_seq', 1, true);


--
-- Name: arqueos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.arqueos_id_seq', 1, false);


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.categories_id_seq', 1, false);


--
-- Name: compra_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.compra_items_id_seq', 1, false);


--
-- Name: compras_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.compras_id_seq', 1, false);


--
-- Name: email_codes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.email_codes_id_seq', 22, true);


--
-- Name: empleados_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.empleados_id_seq', 1, false);


--
-- Name: gastos_operativos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gastos_operativos_id_seq', 1, false);


--
-- Name: insumos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.insumos_id_seq', 1, false);


--
-- Name: inventory_log_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.inventory_log_id_seq', 1, false);


--
-- Name: mesas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mesas_id_seq', 1, false);


--
-- Name: pedido_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pedido_items_id_seq', 1, false);


--
-- Name: pedidos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pedidos_id_seq', 1, false);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.products_id_seq', 1, false);


--
-- Name: receipt_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.receipt_settings_id_seq', 1, false);


--
-- Name: receta_ingredientes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.receta_ingredientes_id_seq', 1, false);


--
-- Name: recetas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recetas_id_seq', 1, false);


--
-- Name: repartidores_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.repartidores_id_seq', 1, false);


--
-- Name: saas_plans_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.saas_plans_id_seq', 3, true);


--
-- Name: subscription_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.subscription_requests_id_seq', 1, false);


--
-- Name: turnos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.turnos_id_seq', 1, false);


--
-- Name: user_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.user_settings_id_seq', 1, false);


--
-- Name: activation activation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activation
    ADD CONSTRAINT activation_pkey PRIMARY KEY (id);


--
-- Name: admin_payments admin_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_payments
    ADD CONSTRAINT admin_payments_pkey PRIMARY KEY (id);


--
-- Name: app_users app_users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_users
    ADD CONSTRAINT app_users_email_key UNIQUE (email);


--
-- Name: app_users app_users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_users
    ADD CONSTRAINT app_users_pkey PRIMARY KEY (id);


--
-- Name: arqueos arqueos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.arqueos
    ADD CONSTRAINT arqueos_pkey PRIMARY KEY (id);


--
-- Name: auth_sessions auth_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT auth_sessions_pkey PRIMARY KEY (token);


--
-- Name: caja_sesiones caja_sesiones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caja_sesiones
    ADD CONSTRAINT caja_sesiones_pkey PRIMARY KEY (user_id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: compra_items compra_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compra_items
    ADD CONSTRAINT compra_items_pkey PRIMARY KEY (id);


--
-- Name: compras compras_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compras
    ADD CONSTRAINT compras_pkey PRIMARY KEY (id);


--
-- Name: email_codes email_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_codes
    ADD CONSTRAINT email_codes_pkey PRIMARY KEY (id);


--
-- Name: empleados empleados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.empleados
    ADD CONSTRAINT empleados_pkey PRIMARY KEY (id);


--
-- Name: gastos_operativos gastos_operativos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operativos
    ADD CONSTRAINT gastos_operativos_pkey PRIMARY KEY (id);


--
-- Name: insumos insumos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.insumos
    ADD CONSTRAINT insumos_pkey PRIMARY KEY (id);


--
-- Name: inventory_log inventory_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_log
    ADD CONSTRAINT inventory_log_pkey PRIMARY KEY (id);


--
-- Name: mesas mesas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mesas
    ADD CONSTRAINT mesas_pkey PRIMARY KEY (id);


--
-- Name: pedido_items pedido_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedido_items
    ADD CONSTRAINT pedido_items_pkey PRIMARY KEY (id);


--
-- Name: pedido_secuencias pedido_secuencias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedido_secuencias
    ADD CONSTRAINT pedido_secuencias_pkey PRIMARY KEY (user_id);


--
-- Name: pedidos pedidos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedidos
    ADD CONSTRAINT pedidos_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: receipt_settings receipt_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.receipt_settings
    ADD CONSTRAINT receipt_settings_pkey PRIMARY KEY (id);


--
-- Name: receipt_settings receipt_settings_user_id_tipo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.receipt_settings
    ADD CONSTRAINT receipt_settings_user_id_tipo_key UNIQUE (user_id, tipo);


--
-- Name: receta_ingredientes receta_ingredientes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.receta_ingredientes
    ADD CONSTRAINT receta_ingredientes_pkey PRIMARY KEY (id);


--
-- Name: recetas recetas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recetas
    ADD CONSTRAINT recetas_pkey PRIMARY KEY (id);


--
-- Name: repartidores repartidores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repartidores
    ADD CONSTRAINT repartidores_pkey PRIMARY KEY (id);


--
-- Name: saas_plans saas_plans_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saas_plans
    ADD CONSTRAINT saas_plans_code_key UNIQUE (code);


--
-- Name: saas_plans saas_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saas_plans
    ADD CONSTRAINT saas_plans_pkey PRIMARY KEY (id);


--
-- Name: saas_settings saas_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saas_settings
    ADD CONSTRAINT saas_settings_pkey PRIMARY KEY (id);


--
-- Name: subscription_requests subscription_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_requests
    ADD CONSTRAINT subscription_requests_pkey PRIMARY KEY (id);


--
-- Name: turnos turnos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.turnos
    ADD CONSTRAINT turnos_pkey PRIMARY KEY (id);


--
-- Name: user_settings user_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_settings
    ADD CONSTRAINT user_settings_pkey PRIMARY KEY (id);


--
-- Name: user_settings user_settings_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_settings
    ADD CONSTRAINT user_settings_user_id_key UNIQUE (user_id);


--
-- Name: idx_admin_payments_status_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_payments_status_date ON public.admin_payments USING btree (status, created_at DESC);


--
-- Name: idx_app_users_status_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_app_users_status_active ON public.app_users USING btree (account_status, last_active_at);


--
-- Name: idx_arqueos_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_arqueos_user_id ON public.arqueos USING btree (user_id, fecha DESC);


--
-- Name: idx_auth_sessions_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_sessions_token ON public.auth_sessions USING btree (token);


--
-- Name: idx_auth_sessions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_sessions_user ON public.auth_sessions USING btree (user_id);


--
-- Name: idx_categories_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_categories_user_id ON public.categories USING btree (user_id);


--
-- Name: idx_email_codes_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_email_codes_lookup ON public.email_codes USING btree (email, purpose, used);


--
-- Name: idx_empleados_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_empleados_user_id ON public.empleados USING btree (user_id);


--
-- Name: idx_inventory_log_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_inventory_log_user_id ON public.inventory_log USING btree (user_id, created_at DESC);


--
-- Name: idx_pedidos_user_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pedidos_user_created ON public.pedidos USING btree (user_id, created_at);


--
-- Name: idx_pedidos_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pedidos_user_id ON public.pedidos USING btree (user_id, created_at DESC);


--
-- Name: idx_products_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_products_user_id ON public.products USING btree (user_id);


--
-- Name: idx_sub_requests_status_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_sub_requests_status_date ON public.subscription_requests USING btree (status, created_at DESC);


--
-- Name: auth_sessions auth_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT auth_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.app_users(id) ON DELETE CASCADE;


--
-- Name: compra_items compra_items_compra_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compra_items
    ADD CONSTRAINT compra_items_compra_id_fkey FOREIGN KEY (compra_id) REFERENCES public.compras(id) ON DELETE CASCADE;


--
-- Name: pedido_items pedido_items_pedido_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedido_items
    ADD CONSTRAINT pedido_items_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES public.pedidos(id) ON DELETE CASCADE;


--
-- Name: products products_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE SET NULL;


--
-- Name: receta_ingredientes receta_ingredientes_receta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.receta_ingredientes
    ADD CONSTRAINT receta_ingredientes_receta_id_fkey FOREIGN KEY (receta_id) REFERENCES public.recetas(id) ON DELETE CASCADE;


--
-- Name: turnos turnos_empleado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.turnos
    ADD CONSTRAINT turnos_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES public.empleados(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict HihANvFYqceng96mpKsBsIZOKwVICGbvGIiSmU4ndWe0WvHkFKppY9dcAEelCup


-- Undo the settings above for poolers that reuse this connection.
RESET ALL;
