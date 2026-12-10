// React does not type the Invoker Commands API attributes yet, so add them for
// the declarative dialog trigger and close control.
import "react";

declare module "react" {
	interface ButtonHTMLAttributes<T> {
		command?:
			| "close"
			| "hide-popover"
			| "request-close"
			| "show-modal"
			| "show-popover"
			| "toggle-popover"
			| `--${string}`;
		commandfor?: string;
	}
}
