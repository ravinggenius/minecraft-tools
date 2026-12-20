import classNames from "classnames";

import ActionButton from "@/components/ActionButton/ActionButton";
import Anchor from "@/components/Anchor/Anchor";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import NavigationTree from "@/components/NavigationTree/NavigationTree";
import SiteMasthead from "@/components/SiteMasthead/SiteMasthead";
import { Profile } from "@/domains/profile/schema";
import { loadPageTranslations } from "@/i18n/server";
import { SupportedLocale } from "@/i18n/settings";
import type { ServerAction } from "@/library/server-action";

import { ALL as BASE_RESOURCES } from "./data";
import MenuAutoClose from "./MenuAutoClose";
import styles from "./SiteDeck.module.scss";

const MENU_ID = "site-menu";

export default async function SiteDeck({
	className,
	deleteSessionAction,
	locale,
	profile
}: {
	className?: string;
	deleteSessionAction: ServerAction;
	locale: SupportedLocale;
	profile?: Pick<Profile, "name"> | undefined;
}) {
	const { t } = await loadPageTranslations(locale, "component-site-deck");

	return (
		<>
			<div className={classNames(styles.deck, className)}>
				<SiteMasthead
					{...{ locale }}
					className={styles.header}
					tagline={t("branding.tagline")}
					title={t("branding.title")}
				/>

				<Button
					aria-controls={MENU_ID}
					aria-haspopup="dialog"
					aria-label={t("table-of-contents.label", {
						context: "closed"
					})}
					className={styles.toggle}
					command="show-modal"
					commandfor={MENU_ID}
					type="button"
					variant="inline"
				>
					<Icon
						aria-hidden
						className={styles["toggle-icon"]}
						code="box"
					/>
				</Button>
			</div>

			<dialog
				aria-label={t("table-of-contents.menu")}
				className={styles.menu}
				id={MENU_ID}
			>
				<MenuAutoClose menuId={MENU_ID} />

				<div className={styles["menu-header"]}>
					<Button
						aria-label={t("table-of-contents.label", {
							context: "opened"
						})}
						autoFocus
						className={styles["menu-close"]}
						command="close"
						commandfor={MENU_ID}
						type="button"
						variant="inline"
					>
						<Icon
							aria-hidden
							className={styles["menu-close-icon"]}
							code="cross"
						/>
					</Button>
				</div>

				<nav
					aria-label={t("navigation.label")}
					className={styles["menu-body"]}
				>
					{profile ? (
						<>
							<Anchor
								href={`/${locale}/profile`}
								variant="inline"
							>
								{t("authentication.profile", {
									name: profile.name
								})}
							</Anchor>

							<ActionButton
								action={deleteSessionAction}
								label={t("authentication.log-out-cta")}
							/>
						</>
					) : (
						<>
							<Anchor
								href={`/${locale}/profiles/new`}
								variant="secondary"
							>
								{t("authentication.sign-up-cta")}
							</Anchor>

							<Anchor
								href={`/${locale}/sessions/new`}
								variant="inline"
							>
								{t("authentication.log-in-cta")}
							</Anchor>
						</>
					)}

					<NavigationTree
						{...{ locale }}
						branches={BASE_RESOURCES}
						className={styles["tree-root"]}
					/>
				</nav>
			</dialog>
		</>
	);
}
