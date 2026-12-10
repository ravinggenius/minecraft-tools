"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export default function MenuAutoClose({ menuId }: { menuId: string }) {
	const pathname = usePathname();
	const initialPathname = useRef(pathname);

	useEffect(() => {
		if (pathname === initialPathname.current) {
			return;
		}

		const menu = document.getElementById(menuId);

		if (!(menu instanceof HTMLDialogElement)) {
			return;
		}

		if (menu.open) {
			menu.close();
		}
	}, [menuId, pathname]);

	return null;
}
