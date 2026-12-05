--
-- PostgreSQL database dump
--

\restrict 0xuCeGHPctalgldTcJcSeef5D24XO27Vm1bUygbryy263eKPU5M3ChG0v4HjVJ0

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
    created_at timestamp with time zone DEFAULT now(),
    billing_cycle text DEFAULT 'monthly'::text,
    request_id integer,
    user_email text DEFAULT ''::text,
    business_name text DEFAULT ''::text,
    plan_code text DEFAULT ''::text,
    receipt_url text DEFAULT ''::text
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
    password_hash text,
    business_name text,
    role text DEFAULT 'owner'::text,
    account_status text DEFAULT 'active'::text,
    last_active_at timestamp with time zone DEFAULT now(),
    plan_name text DEFAULT 'Gratis'::text,
    business_type text DEFAULT ''::text,
    plan_code text DEFAULT 'trial'::text,
    subscription_status text DEFAULT 'trial'::text,
    billing_cycle text DEFAULT 'monthly'::text,
    trial_ends_at timestamp with time zone,
    plan_expires_at timestamp with time zone,
    max_branches integer DEFAULT 1,
    primary_sector text DEFAULT ''::text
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
    opening_amount numeric(10,2) DEFAULT 0,
    closing_amount numeric(10,2),
    opened_at timestamp with time zone DEFAULT now(),
    closed_at timestamp with time zone,
    user_id text,
    hora_apertura text,
    hora_cierre text,
    empleado_nombre text,
    monto_inicial numeric DEFAULT 0,
    ventas_efectivo numeric DEFAULT 0,
    efectivo_sistema numeric DEFAULT 0,
    efectivo_esperado numeric DEFAULT 0,
    efectivo_declarado numeric DEFAULT 0,
    qr_sistema numeric DEFAULT 0,
    tarjeta_sistema numeric DEFAULT 0,
    diferencia numeric DEFAULT 0,
    nota text,
    productos_vendidos jsonb,
    fecha text,
    created_at timestamp with time zone DEFAULT now(),
    apertura_iso text,
    total_ventas numeric DEFAULT 0,
    total_general numeric DEFAULT 0,
    gastos_efectivo numeric DEFAULT 0,
    pedidos_efectivo integer DEFAULT 0,
    pedidos_qr integer DEFAULT 0,
    pedidos_tarjeta integer DEFAULT 0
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
    expires_at timestamp with time zone NOT NULL,
    device_label text DEFAULT 'Navegador Web'::text,
    active_module text DEFAULT 'inicio'::text,
    last_seen_at timestamp with time zone DEFAULT now(),
    is_primary boolean DEFAULT false,
    control_request_status text DEFAULT ''::text,
    control_requested_at timestamp with time zone
);


--
-- Name: caja_sesiones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.caja_sesiones (
    id integer NOT NULL,
    user_id text,
    monto_inicial numeric DEFAULT 0,
    monto_final numeric,
    estado text DEFAULT 'abierta'::text,
    abierta_en timestamp with time zone DEFAULT now(),
    cerrada_en timestamp with time zone,
    notas text,
    created_at timestamp with time zone DEFAULT now(),
    session_data jsonb,
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: caja_sesiones_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.caja_sesiones_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: caja_sesiones_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.caja_sesiones_id_seq OWNED BY public.caja_sesiones.id;


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id integer NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id text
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
    insumo_id integer,
    quantity numeric(12,2) DEFAULT 0 NOT NULL,
    cost numeric(10,2) DEFAULT 0 NOT NULL,
    insumo_nombre text,
    unidad text DEFAULT 'unidad'::text,
    cantidad numeric DEFAULT 0,
    precio_unit numeric DEFAULT 0,
    subtotal numeric DEFAULT 0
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
    supplier text,
    total numeric(10,2) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id text,
    insumo_id integer,
    proveedor text,
    descripcion text,
    cantidad numeric DEFAULT 1,
    costo_total numeric DEFAULT 0,
    fecha date DEFAULT CURRENT_DATE,
    nota text DEFAULT ''::text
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
    code character varying(16) NOT NULL,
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
    name text,
    role text DEFAULT 'mesero'::text,
    pin text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id text,
    nombre text,
    rol text DEFAULT 'cajero'::text,
    activo boolean DEFAULT true,
    updated_at timestamp with time zone DEFAULT now()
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
-- Name: gastos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gastos (
    id integer NOT NULL,
    concept text NOT NULL,
    category text,
    amount numeric(10,2) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id text,
    categoria text DEFAULT 'General'::text,
    descripcion text,
    monto numeric DEFAULT 0,
    fecha date DEFAULT CURRENT_DATE,
    metodo_pago text DEFAULT 'efectivo'::text
);


--
-- Name: gastos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gastos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gastos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gastos_id_seq OWNED BY public.gastos.id;


--
-- Name: gastos_operativos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gastos_operativos (
    id integer NOT NULL,
    user_id text,
    categoria text DEFAULT 'General'::text,
    descripcion text,
    monto numeric DEFAULT 0,
    fecha date DEFAULT CURRENT_DATE,
    metodo_pago text DEFAULT 'efectivo'::text,
    created_at timestamp with time zone DEFAULT now()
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
    name text NOT NULL,
    unit text DEFAULT 'unidad'::text NOT NULL,
    cost numeric(10,2) DEFAULT 0 NOT NULL,
    stock numeric(12,2) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id text,
    nombre text,
    unidad text DEFAULT 'kg'::text,
    costo_unitario numeric DEFAULT 0,
    stock_actual numeric DEFAULT 0,
    stock_minimo numeric DEFAULT 0,
    updated_at timestamp with time zone DEFAULT now()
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
    user_id text,
    action text NOT NULL,
    product_id integer,
    product_name text,
    old_stock numeric DEFAULT 0,
    new_stock numeric DEFAULT 0,
    old_price numeric DEFAULT 0,
    new_price numeric DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    category_name text DEFAULT 'Sin categoría'::text,
    details text DEFAULT ''::text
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
    name text,
    status text DEFAULT 'libre'::text,
    created_at timestamp with time zone DEFAULT now(),
    user_id text,
    nombre text,
    capacidad integer DEFAULT 4,
    estado text DEFAULT 'libre'::text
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
    pedido_id integer,
    product_id integer,
    product_name text,
    quantity integer DEFAULT 1,
    price numeric(10,2) DEFAULT 0,
    nombre text,
    cantidad numeric DEFAULT 1,
    precio_unitario numeric DEFAULT 0,
    subtotal numeric DEFAULT 0,
    precio numeric DEFAULT 0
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
    user_id text NOT NULL,
    ultimo_numero integer DEFAULT 0
);


--
-- Name: pedidos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pedidos (
    id integer NOT NULL,
    order_type text DEFAULT 'mostrador'::text,
    mesa_id integer,
    repartidor_id integer,
    customer_name text,
    status text DEFAULT 'pendiente'::text,
    total numeric(10,2) DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    user_id text,
    numero_pedido integer,
    tipo text DEFAULT 'sucursal'::text,
    estado text DEFAULT 'completado'::text,
    pago text DEFAULT 'efectivo'::text,
    enviar_cocina boolean DEFAULT false,
    cocina_estado text DEFAULT 'pendiente'::text,
    cliente_nombre text,
    cliente_telefono text,
    direccion text,
    subtotal numeric DEFAULT 0,
    descuento numeric DEFAULT 0,
    notas text,
    mesa_nombre text,
    repartidor_nombre text,
    numero_cliente text,
    nota text,
    cocina_procesando_at timestamp with time zone,
    cocina_entregado_at timestamp with time zone,
    cocina_no_entregado_at timestamp with time zone,
    cocina_motivo text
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
-- Name: pos_modules_catalog; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pos_modules_catalog (
    id text NOT NULL,
    label text NOT NULL,
    description text DEFAULT ''::text,
    category text DEFAULT 'operativo'::text,
    icon_key text DEFAULT 'package'::text,
    is_core boolean DEFAULT false,
    is_implemented boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: pos_receipt_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pos_receipt_settings (
    user_id text NOT NULL,
    tipo text NOT NULL,
    settings_json jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: pos_sectors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pos_sectors (
    id text NOT NULL,
    label text NOT NULL,
    short_desc text DEFAULT ''::text,
    badge text DEFAULT 'Negocio'::text,
    image_url text DEFAULT ''::text,
    highlights jsonb DEFAULT '[]'::jsonb,
    gradient_fallback text DEFAULT 'from-emerald-900/85 via-slate-900 to-black'::text,
    enabled_modules jsonb DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    module_features jsonb DEFAULT '{}'::jsonb
);


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id integer NOT NULL,
    name text NOT NULL,
    category_id integer,
    price numeric(10,2) DEFAULT 0 NOT NULL,
    stock integer DEFAULT 0 NOT NULL,
    image_url text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id text,
    min_stock numeric DEFAULT 5,
    updated_at timestamp with time zone DEFAULT now()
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
    business_name text DEFAULT ''::text NOT NULL,
    address text DEFAULT ''::text NOT NULL,
    phone text DEFAULT ''::text NOT NULL,
    footer text DEFAULT ''::text NOT NULL,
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
    user_id text,
    product_id integer,
    insumo_id integer,
    cantidad numeric DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    receta_id integer,
    insumo_nombre text,
    unidad text DEFAULT 'unidad'::text,
    costo_linea numeric DEFAULT 0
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
    product_id integer NOT NULL,
    insumo_id integer NOT NULL,
    quantity numeric(12,2) DEFAULT 0 NOT NULL,
    user_id text,
    product_nombre text,
    precio_venta numeric DEFAULT 0,
    costo_calculado numeric DEFAULT 0,
    margen_ganancia numeric DEFAULT 0,
    updated_at timestamp with time zone DEFAULT now()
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
-- Name: recibo_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recibo_settings (
    id integer NOT NULL,
    user_id text,
    nombre_negocio text,
    nit text,
    direccion text,
    telefono text,
    mensaje_pie text,
    mostrar_logo boolean DEFAULT true,
    logo_url text,
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: recibo_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.recibo_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: recibo_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.recibo_settings_id_seq OWNED BY public.recibo_settings.id;


--
-- Name: repartidores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.repartidores (
    id integer NOT NULL,
    name text,
    phone text,
    active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    user_id text,
    nombre text,
    telefono text,
    vehiculo text,
    activo boolean DEFAULT true,
    placa text,
    plate text DEFAULT ''::text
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
    updated_at timestamp with time zone DEFAULT now(),
    currency text DEFAULT 'BOB'::text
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
    updated_at timestamp with time zone DEFAULT now(),
    payment_methods jsonb DEFAULT '[]'::jsonb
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
    created_at timestamp with time zone DEFAULT now(),
    selected_sector text DEFAULT ''::text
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
    employee_id integer NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    ends_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id text,
    empleado_id integer,
    entrada timestamp with time zone DEFAULT now(),
    salida timestamp with time zone,
    notas text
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
    currency text DEFAULT 'BOB'::text NOT NULL,
    country text DEFAULT 'BO'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id text,
    currency_code text DEFAULT 'BOB'::text,
    business_name text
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
-- Name: caja_sesiones id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caja_sesiones ALTER COLUMN id SET DEFAULT nextval('public.caja_sesiones_id_seq'::regclass);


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
-- Name: gastos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos ALTER COLUMN id SET DEFAULT nextval('public.gastos_id_seq'::regclass);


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
-- Name: recibo_settings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibo_settings ALTER COLUMN id SET DEFAULT nextval('public.recibo_settings_id_seq'::regclass);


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
1	t	premium	2026-10-26 00:48:22.177233+00
\.


--
-- Data for Name: admin_payments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.admin_payments (id, user_id, plan_name, amount, currency, payment_method, status, note, created_at, billing_cycle, request_id, user_email, business_name, plan_code, receipt_url) FROM stdin;
\.


--
-- Data for Name: app_users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.app_users (id, email, first_name, last_name, second_last_name, birth_date, created_at, password_hash, business_name, role, account_status, last_active_at, plan_name, business_type, plan_code, subscription_status, billing_cycle, trial_ends_at, plan_expires_at, max_branches, primary_sector) FROM stdin;
2	nicanorolorio82@gmail.com	nicanor	guerra	\N	\N	2026-11-24 14:38:45.309028+00	9676a4590aa81ced71e89d11fc6b2ae1:c1109a5f782d0acb01eb6a79814f4b53d069b5e50f65348d9ed4d6800283beb845032621887680b4adc70762b6c2805ba9419f9dc8dc9a7e22f3d63d5e7f7f9e	la casa del colla	owner	active	2026-12-04 16:26:56.521804+00	Prueba Gratis (14d)	cafeteria	trial	trial	monthly	2026-12-10 15:26:46.784+00	\N	1	heladeria
3	arturolorio82@gmail.com	Administrador	KaluPOS	\N	\N	2026-11-24 15:41:32.298582+00	\N	KaluPOS Admin	superadmin	active	2026-11-28 01:50:10.377517+00	Maestro		superadmin	active	monthly	\N	\N	1	
\.


--
-- Data for Name: arqueos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.arqueos (id, opening_amount, closing_amount, opened_at, closed_at, user_id, hora_apertura, hora_cierre, empleado_nombre, monto_inicial, ventas_efectivo, efectivo_sistema, efectivo_esperado, efectivo_declarado, qr_sistema, tarjeta_sistema, diferencia, nota, productos_vendidos, fecha, created_at, apertura_iso, total_ventas, total_general, gastos_efectivo, pedidos_efectivo, pedidos_qr, pedidos_tarjeta) FROM stdin;
\.


--
-- Data for Name: auth_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auth_sessions (token, user_id, created_at, expires_at, device_label, active_module, last_seen_at, is_primary, control_request_status, control_requested_at) FROM stdin;
8f1106380b6d7c1c0e4b332a1012d38cd7cbb4c5f0afa542a96a1963cf81e367	2	2026-11-28 01:53:23.466496+00	2026-12-28 01:53:23.457+00	Computadora Windows	inicio	2026-12-04 17:25:55.555286+00	t		\N
8148fe56d38b39579a7c9903f3257df8c55908827eafe4b6dd9da4cff25270fb	3	2026-11-26 00:10:58.023254+00	2026-12-26 00:10:58.014+00	Navegador Web	inicio	2026-11-26 15:25:24.370892+00	f		\N
0ec410615f5417b95b1229a9a21c0edba75ca06aa40ed8964106e9c8f10556a0	3	2026-11-26 02:27:31.239967+00	2026-12-26 02:27:31.233+00	Navegador Web	inicio	2026-11-26 15:25:24.370892+00	f		\N
8dd39124c6cacf6db073ed20ec9870f4e7365e75a17dabcea1c75a1ad35e72d9	3	2026-11-26 02:42:31.648524+00	2026-12-26 02:42:31.642+00	Navegador Web	inicio	2026-11-26 15:25:24.370892+00	f		\N
ed33fe81be2880aa95a80727b7a38697c5d2e1fdff5982f3dc5c941b9e34c596	2	2026-11-26 19:23:46.55883+00	2026-12-26 19:23:46.55+00	Celular Android	ventas	2026-11-26 20:44:28.087894+00	f		\N
24da17dbe7fb63ee4d5eabe11af83f1cacb41bc398ea0c2c12cf28b0e1b1a441	2	2026-11-26 21:07:50.110663+00	2026-12-26 21:07:50.103+00	Celular Android	inicio	2026-11-28 03:32:50.178499+00	f		2026-11-26 21:09:03.697121+00
\.


--
-- Data for Name: caja_sesiones; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.caja_sesiones (id, user_id, monto_inicial, monto_final, estado, abierta_en, cerrada_en, notas, created_at, session_data, updated_at) FROM stdin;
\.


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.categories (id, name, created_at, user_id) FROM stdin;
1	Bebidas	2026-10-26 00:48:22.177233+00	\N
4	salteñas	2026-11-24 23:05:01.559932+00	2
\.


--
-- Data for Name: compra_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.compra_items (id, compra_id, insumo_id, quantity, cost, insumo_nombre, unidad, cantidad, precio_unit, subtotal) FROM stdin;
\.


--
-- Data for Name: compras; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.compras (id, supplier, total, created_at, user_id, insumo_id, proveedor, descripcion, cantidad, costo_total, fecha, nota) FROM stdin;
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
10	arturo32018@gmail.com	906148	signin	\N	f	2026-10-25 06:17:14.559+00	2026-10-25 06:02:14.620758+00	0
11	arturoolorio82@gmail.com	649607	register	mvnhqqoftv0go3mqke	f	2026-10-25 07:18:05.679+00	2026-10-25 07:13:05.688313+00	0
12	nicanorolorio82@gmail.com	393403	register	mvnhshk3auh6skz6si	f	2026-10-25 07:19:27.171+00	2026-10-25 07:14:27.180767+00	0
13	nicog6277@gmail.com	365670	register	mvonc8wpdi8khaoatm	t	2026-10-26 02:42:33.337+00	2026-10-26 02:37:33.348398+00	0
14	nicog6277@gmail.com	578729	signin	\N	t	2026-10-28 01:18:59.315+00	2026-10-28 01:13:59.324077+00	0
15	nicog6277@gmail.com	343012	signin	\N	t	2026-11-06 21:37:11.486+00	2026-11-06 21:32:11.495917+00	0
16	nicog6277@gmail.com	463593	signin	\N	t	2026-11-23 20:16:02.716+00	2026-11-23 20:11:02.730938+00	0
17	nicanorolorio82@gmail.com	443092	register	mwustrd3kgrw193fx8	t	2026-11-24 14:42:27.879+00	2026-11-24 14:37:27.886701+00	0
18	nicanorolorio82@gmail.com	28780451	reset	mwv860tsby54b8924k	f	2026-11-24 21:51:54.256+00	2026-11-24 21:46:54.265694+00	0
19	nicanorolorio82@gmail.com	34269438	reset	mwv8cwlcs1lmgl5nx1	f	2026-11-24 21:57:15.36+00	2026-11-24 21:52:15.409685+00	0
20	kalu320188@gmail.com	195358	register	mwwmst4v11chnkl2x0	f	2026-11-25 21:29:18.175+00	2026-11-25 21:24:18.188572+00	0
21	nicolasolorio82@gmail.com	896991	register	mwwnfc6xdiagcq89z8	f	2026-11-25 21:46:49.305+00	2026-11-25 21:41:49.324231+00	0
22	nicolasolorio82@gmail.com	409709	register	mwwngtb0m8yyaahw30	f	2026-11-25 21:47:58.14+00	2026-11-25 21:42:58.184795+00	1
23	nicolasolorio82@gmail.com	020513	register	mwwnw8s9mlliu15m7n	f	2026-11-25 21:59:58.041+00	2026-11-25 21:54:58.049693+00	0
\.


--
-- Data for Name: empleados; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.empleados (id, name, role, pin, active, created_at, user_id, nombre, rol, activo, updated_at) FROM stdin;
\.


--
-- Data for Name: gastos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gastos (id, concept, category, amount, created_at, user_id, categoria, descripcion, monto, fecha, metodo_pago) FROM stdin;
\.


--
-- Data for Name: gastos_operativos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gastos_operativos (id, user_id, categoria, descripcion, monto, fecha, metodo_pago, created_at) FROM stdin;
\.


--
-- Data for Name: insumos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.insumos (id, name, unit, cost, stock, created_at, user_id, nombre, unidad, costo_unitario, stock_actual, stock_minimo, updated_at) FROM stdin;
\.


--
-- Data for Name: inventory_log; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inventory_log (id, user_id, action, product_id, product_name, old_stock, new_stock, old_price, new_price, created_at, category_name, details) FROM stdin;
9	2	created	\N	Categoría: salteñas	0	0	0	0	2026-11-24 23:05:01.581261+00	salteñas	Se creó la categoría "salteñas"
10	2	created	4	salteña de carne	0	500	0	8	2026-11-24 23:05:32.951804+00	salteñas	Se añadió el producto "salteña de carne" con 500 unidades (Categoría: salteñas)
\.


--
-- Data for Name: mesas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mesas (id, name, status, created_at, user_id, nombre, capacidad, estado) FROM stdin;
1	Mesa 1	libre	2026-10-26 00:48:22.177233+00	\N	\N	4	libre
2	Mesa 2	libre	2026-10-26 00:48:22.177233+00	\N	\N	4	libre
3	Mesa 3	libre	2026-10-26 00:48:22.177233+00	\N	\N	4	libre
4	Mesa 4	libre	2026-10-26 00:48:22.177233+00	\N	\N	4	libre
\.


--
-- Data for Name: pedido_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pedido_items (id, pedido_id, product_id, product_name, quantity, price, nombre, cantidad, precio_unitario, subtotal, precio) FROM stdin;
\.


--
-- Data for Name: pedido_secuencias; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pedido_secuencias (user_id, ultimo_numero) FROM stdin;
1	11
\.


--
-- Data for Name: pedidos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pedidos (id, order_type, mesa_id, repartidor_id, customer_name, status, total, created_at, user_id, numero_pedido, tipo, estado, pago, enviar_cocina, cocina_estado, cliente_nombre, cliente_telefono, direccion, subtotal, descuento, notas, mesa_nombre, repartidor_nombre, numero_cliente, nota, cocina_procesando_at, cocina_entregado_at, cocina_no_entregado_at, cocina_motivo) FROM stdin;
\.


--
-- Data for Name: pos_modules_catalog; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pos_modules_catalog (id, label, description, category, icon_key, is_core, is_implemented, sort_order, created_at) FROM stdin;
inicio	Inicio	Resumen diario en vivo, turno de caja y actividad.	nucleo	home	t	t	1	2026-11-27 01:16:47.738378+00
ventas	Ventas (POS)	Cobro rápido en mostrador, mesas, llevar y delivery.	operativo	store	f	t	2	2026-11-27 01:16:47.755756+00
inventario	Inventario	Catálogo de productos, precios, categorías y stock.	operativo	package	f	t	3	2026-11-27 01:16:47.773018+00
cocina	Cocina	Monitor de comandas en tiempo real para preparación.	operativo	utensils	f	t	4	2026-11-27 01:16:47.787993+00
recibos	Recibos	Diseño personalizado e impresión térmica 58/80 mm.	operativo	receipt	f	t	5	2026-11-27 01:16:47.805388+00
finanzas	Finanzas	Arqueos de caja, balance diario y control de gastos.	operativo	line_chart	f	t	6	2026-11-27 01:16:47.820249+00
compras	Compras y Costos	Insumos, proveedores, cajas/basquetas y recetas.	operativo	trending_down	f	t	7	2026-11-27 01:16:47.837029+00
equipo	Equipo	Empleados, roles con PIN de 4 dígitos y turnos.	operativo	users	f	t	8	2026-11-27 01:16:47.851816+00
administrador	Administrador	Control del dueño: cuenta, clave, sucursales y finanzas globales.	operativo	shield_check	f	t	9	2026-11-28 02:47:19.771221+00
ajustes	Ajustes	País, moneda, horario oficial y configuración.	nucleo	settings	t	t	10	2026-11-27 01:16:47.868759+00
planes	Planes	Suscripción mensual/anual y envío de comprobantes.	nucleo	crown	t	t	11	2026-11-27 01:16:47.883519+00
\.


--
-- Data for Name: pos_receipt_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pos_receipt_settings (user_id, tipo, settings_json, updated_at) FROM stdin;
1	cliente	{"tipo": "cliente", "slogan": "sos colla", "logo_url": "data:image/png;base64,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", "telefono": "464575896", "direccion": "sexto anillo virgen de lujam", "ancho_papel": "80mm", "footer_texto": "45 minutos de demora Gracias por su preferencia", "mostrar_logo": true, "mostrar_mesa": true, "mostrar_nota": true, "mostrar_pago": true, "mostrar_fecha": true, "mostrar_total": true, "nombre_negocio": "la casa del colla ", "mostrar_repartidor": true, "mostrar_numero_cliente": true}	2026-11-06 21:33:24.581252+00
1	cocina	{"tipo": "cocina", "slogan": "", "logo_url": null, "telefono": "", "direccion": "", "ancho_papel": "80mm", "footer_texto": "", "mostrar_logo": false, "mostrar_mesa": true, "mostrar_nota": true, "mostrar_pago": false, "mostrar_fecha": true, "mostrar_total": false, "nombre_negocio": "", "mostrar_repartidor": true, "mostrar_numero_cliente": true}	2026-11-06 21:33:24.606268+00
\.


--
-- Data for Name: pos_sectors; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pos_sectors (id, label, short_desc, badge, image_url, highlights, gradient_fallback, enabled_modules, is_active, sort_order, created_at, updated_at, module_features) FROM stdin;
almacen	Almacén	Abarrotes, ventas al detalle, control de existencias y cierre de caja diario.	Comercio	https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80	["Stock en vivo", "Ventas rápidas", "Arqueos"]	from-emerald-900/85 via-slate-900 to-black	["inicio", "ventas", "inventario", "recibos", "finanzas", "compras", "equipo", "ajustes", "planes", "administrador"]	t	5	2026-11-27 01:16:47.978288+00	2026-11-27 01:16:47.978288+00	{}
farmacia	Farmacia	Medicamentos, unidades o cajas, inventario controlado y caja por turno.	Salud	https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80	["Inventario", "Cajas y Unidades", "Turnos"]	from-teal-900/85 via-cyan-950 to-black	["inicio", "ventas", "inventario", "recibos", "finanzas", "compras", "equipo", "ajustes", "planes", "administrador"]	t	6	2026-11-27 01:16:47.995632+00	2026-11-27 01:16:47.995632+00	{}
micromercado	Micromercado	Productos variados de alta rotación, cobro ágil y control de proveedores.	Retail	https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80	["Alta rotación", "Compras", "Finanzas"]	from-blue-900/85 via-slate-900 to-black	["inicio", "ventas", "inventario", "recibos", "finanzas", "compras", "equipo", "ajustes", "planes", "administrador"]	t	7	2026-11-27 01:16:48.010837+00	2026-11-27 01:16:48.010837+00	{}
heladeria	Heladería	Sabores, copas, toppings, ventas por porción y control de stock diario.	Postres y Frío	https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80	["Porciones", "Toppings", "Recibos 58/80mm"]	from-pink-900/80 via-fuchsia-950 to-black	["inicio", "ventas", "inventario", "cocina", "recibos", "finanzas", "compras", "equipo", "ajustes", "planes", "administrador"]	t	2	2026-11-27 01:16:47.931187+00	2026-11-27 01:16:47.931187+00	{}
salteneria	Salteñería	Horneado por tandas, pedidos ágiles en mostrador, mesas y delivery.	Comida Rápida	https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80	["Cocina", "Mostrador", "Delivery"]	from-orange-900/85 via-amber-950 to-black	["inicio", "ventas", "inventario", "cocina", "recibos", "finanzas", "compras", "equipo", "ajustes", "planes", "administrador"]	t	3	2026-11-27 01:16:47.945952+00	2026-11-27 01:16:47.945952+00	{}
polleria	Pollería	Porciones, cuartos, combos familiares, monitor de cocina y repartidores.	Restaurante	https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80	["Monitor Cocina", "Combos", "Repartidores"]	from-red-900/85 via-orange-950 to-black	["inicio", "ventas", "inventario", "cocina", "recibos", "finanzas", "compras", "equipo", "ajustes", "planes", "administrador"]	t	4	2026-11-27 01:16:47.96325+00	2026-11-27 01:16:47.96325+00	{}
veterinaria	Veterinaria	Alimentos, accesorios, medicamentos y cobro de servicios veterinarios.	Mascotas	https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80	["Productos", "Servicios", "Control diario"]	from-indigo-900/85 via-slate-900 to-black	["inicio", "ventas", "inventario", "recibos", "finanzas", "compras", "equipo", "ajustes", "planes", "administrador"]	t	8	2026-11-27 01:16:48.027705+00	2026-11-27 01:16:48.027705+00	{}
cafeteria	Cafetería	Café de especialidad, repostería, combos rápidos y pedidos para mesa o llevar.	Bebidas y Café	https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80	["Mesas y Llevar", "Combos", "Caja rápida"]	from-amber-900/90 via-stone-900 to-black	["inicio", "ventas", "inventario", "finanzas", "equipo", "ajustes", "planes", "recibos", "cocina", "administrador"]	t	1	2026-11-27 01:16:47.914221+00	2026-11-28 01:50:10.505425+00	{"cocina": {"estados_vivo": true, "comanda_impresion": true}, "equipo": {"turnos": true, "pin_acceso": true}, "ventas": {"mesas": true, "pago_qr": true, "delivery": true, "descuentos": true, "para_llevar": true, "impresion_auto": true}, "compras": {"recetas": true, "compras_caja": true, "basquetas_gramos": false}, "recibos": {"logo_ticket": true, "comanda_cocina": true, "ticket_cliente": true}, "finanzas": {"gastos": true, "arqueo_turno": true, "balance_diario": true}, "inventario": {"fotos": true, "categorias": true, "stock_minimo": true, "codigo_barras": false, "lotes_vencimiento": false}}
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.products (id, name, category_id, price, stock, image_url, active, created_at, user_id, min_stock, updated_at) FROM stdin;
4	salteña de carne	4	8.00	500	data:image/webp;base64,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	t	2026-11-24 23:05:32.911314+00	2	200	2026-11-24 23:05:32.911314+00
\.


--
-- Data for Name: receipt_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.receipt_settings (id, business_name, address, phone, footer, logo_url, updated_at, ancho_papel) FROM stdin;
1					\N	2026-10-26 00:48:22.177233+00	80mm
\.


--
-- Data for Name: receta_ingredientes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.receta_ingredientes (id, user_id, product_id, insumo_id, cantidad, created_at, receta_id, insumo_nombre, unidad, costo_linea) FROM stdin;
\.


--
-- Data for Name: recetas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recetas (id, product_id, insumo_id, quantity, user_id, product_nombre, precio_venta, costo_calculado, margen_ganancia, updated_at) FROM stdin;
\.


--
-- Data for Name: recibo_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recibo_settings (id, user_id, nombre_negocio, nit, direccion, telefono, mensaje_pie, mostrar_logo, logo_url, updated_at) FROM stdin;
\.


--
-- Data for Name: repartidores; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.repartidores (id, name, phone, active, created_at, user_id, nombre, telefono, vehiculo, activo, placa, plate) FROM stdin;
\.


--
-- Data for Name: saas_plans; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.saas_plans (id, code, name, description, price_monthly, price_annual, max_branches, features, is_highlighted, is_active, sort_order, created_at, updated_at, currency) FROM stdin;
2	profesional	Plan Profesional	Control completo de ventas, cocina, compras, recetas y personal.	129	1290	1	["1 tienda con todos los módulos de tu rubro","Monitor de cocina y pedidos delivery","Compras por caja, basqueta y costeo de recetas","Personal con PIN de 4 dígitos y turnos","Auditoría de inventario y finanzas avanzadas"]	t	t	2	2026-11-26 00:10:57.308514+00	2026-11-26 00:10:57.308514+00	BOB
3	multisucursal	Plan Multi-Sucursal	Controla hasta 8 tiendas desde una sola cuenta de administrador.	299	2990	8	["Hasta 8 tiendas bajo un mismo dueño","Panel unificado por sucursal","Todos los módulos del Plan Profesional","Reportes globales consolidados","Soporte prioritario directo"]	f	t	3	2026-11-26 00:10:57.308514+00	2026-11-26 00:10:57.308514+00	BOB
4	plan_individual	plan individual	Para Pequeños Negocios Individual	80	650	1	["Ventas POS rápidas", "Control de inventario", "Cierre de caja por turno", "1 sucursal"]	f	t	1	2026-11-26 21:37:52.099821+00	2026-11-26 21:37:52.099821+00	BOB
1	emprendedor	Plan Emprendedor	Ideal para negocios que inician con 1 punto de venta.	8000	790	1	["1 tienda o punto de venta","Ventas rápidas con efectivo y QR","Inventario en tiempo real","Recibos térmicos 58 mm y 80 mm","Cierre de caja diario"]	f	t	1	2026-11-26 00:10:57.308514+00	2026-11-26 22:11:59.143412+00	BOB
\.


--
-- Data for Name: saas_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.saas_settings (id, default_trial_days, trial_enabled, payment_qr_url, payment_bank_info, whatsapp_support, currency_symbol, updated_at, payment_methods) FROM stdin;
1	14	t			https://wa.me/59100000000	Bs.	2026-11-26 00:10:57.257413+00	[]
\.


--
-- Data for Name: subscription_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.subscription_requests (id, user_id, plan_id, plan_code, plan_name, billing_cycle, amount, payment_method, receipt_image, user_note, status, admin_note, reviewed_by, reviewed_at, created_at, selected_sector) FROM stdin;
\.


--
-- Data for Name: turnos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.turnos (id, employee_id, starts_at, ends_at, created_at, user_id, empleado_id, entrada, salida, notas) FROM stdin;
\.


--
-- Data for Name: user_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_settings (id, currency, country, updated_at, user_id, currency_code, business_name) FROM stdin;
1	BOB	BO	2026-10-26 00:48:22.177233+00	\N	BOB	\N
3	BOB	bo	2026-11-24 23:51:11.841862+00	2	BOB	\N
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

SELECT pg_catalog.setval('public.app_users_id_seq', 3, true);


--
-- Name: arqueos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.arqueos_id_seq', 7, true);


--
-- Name: caja_sesiones_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.caja_sesiones_id_seq', 11, true);


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.categories_id_seq', 4, true);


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

SELECT pg_catalog.setval('public.email_codes_id_seq', 23, true);


--
-- Name: empleados_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.empleados_id_seq', 2, true);


--
-- Name: gastos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gastos_id_seq', 1, false);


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

SELECT pg_catalog.setval('public.inventory_log_id_seq', 10, true);


--
-- Name: mesas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mesas_id_seq', 12, true);


--
-- Name: pedido_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pedido_items_id_seq', 14, true);


--
-- Name: pedidos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pedidos_id_seq', 11, true);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.products_id_seq', 4, true);


--
-- Name: receipt_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.receipt_settings_id_seq', 1, true);


--
-- Name: receta_ingredientes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.receta_ingredientes_id_seq', 1, false);


--
-- Name: recetas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recetas_id_seq', 1, false);


--
-- Name: recibo_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recibo_settings_id_seq', 1, false);


--
-- Name: repartidores_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.repartidores_id_seq', 1, true);


--
-- Name: saas_plans_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.saas_plans_id_seq', 4, true);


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

SELECT pg_catalog.setval('public.user_settings_id_seq', 3, true);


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
    ADD CONSTRAINT caja_sesiones_pkey PRIMARY KEY (id);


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
-- Name: gastos gastos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos
    ADD CONSTRAINT gastos_pkey PRIMARY KEY (id);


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
-- Name: pos_modules_catalog pos_modules_catalog_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pos_modules_catalog
    ADD CONSTRAINT pos_modules_catalog_pkey PRIMARY KEY (id);


--
-- Name: pos_receipt_settings pos_receipt_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pos_receipt_settings
    ADD CONSTRAINT pos_receipt_settings_pkey PRIMARY KEY (user_id, tipo);


--
-- Name: pos_sectors pos_sectors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pos_sectors
    ADD CONSTRAINT pos_sectors_pkey PRIMARY KEY (id);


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
-- Name: recibo_settings recibo_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibo_settings
    ADD CONSTRAINT recibo_settings_pkey PRIMARY KEY (id);


--
-- Name: recibo_settings recibo_settings_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibo_settings
    ADD CONSTRAINT recibo_settings_user_id_key UNIQUE (user_id);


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
-- Name: idx_auth_sessions_user_seen; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_sessions_user_seen ON public.auth_sessions USING btree (user_id, last_seen_at DESC);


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
-- Name: idx_pedidos_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pedidos_created ON public.pedidos USING btree (created_at);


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
-- Name: compra_items compra_items_insumo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compra_items
    ADD CONSTRAINT compra_items_insumo_id_fkey FOREIGN KEY (insumo_id) REFERENCES public.insumos(id) ON DELETE SET NULL;


--
-- Name: pedido_items pedido_items_pedido_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedido_items
    ADD CONSTRAINT pedido_items_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES public.pedidos(id) ON DELETE CASCADE;


--
-- Name: pedido_items pedido_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedido_items
    ADD CONSTRAINT pedido_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;


--
-- Name: pedidos pedidos_mesa_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedidos
    ADD CONSTRAINT pedidos_mesa_id_fkey FOREIGN KEY (mesa_id) REFERENCES public.mesas(id) ON DELETE SET NULL;


--
-- Name: pedidos pedidos_repartidor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedidos
    ADD CONSTRAINT pedidos_repartidor_id_fkey FOREIGN KEY (repartidor_id) REFERENCES public.repartidores(id) ON DELETE SET NULL;


--
-- Name: products products_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE SET NULL;


--
-- Name: recetas recetas_insumo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recetas
    ADD CONSTRAINT recetas_insumo_id_fkey FOREIGN KEY (insumo_id) REFERENCES public.insumos(id) ON DELETE CASCADE;


--
-- Name: recetas recetas_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recetas
    ADD CONSTRAINT recetas_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: turnos turnos_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.turnos
    ADD CONSTRAINT turnos_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.empleados(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 0xuCeGHPctalgldTcJcSeef5D24XO27Vm1bUygbryy263eKPU5M3ChG0v4HjVJ0


-- Undo the settings above for poolers that reuse this connection.
RESET ALL;
