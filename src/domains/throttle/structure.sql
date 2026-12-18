CREATE TABLE public.throttles (
	id UUID NOT NULL DEFAULT public.uuid_generate_v4 (),
	created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	key TEXT NOT NULL,
	attempts INTEGER NOT NULL DEFAULT 0,
	window_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	locked_until TIMESTAMPTZ,
	PRIMARY KEY (id),
	CONSTRAINT throttles_key_key UNIQUE (key)
);
