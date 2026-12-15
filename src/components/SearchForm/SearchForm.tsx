"use client";

import classNames from "classnames";
import { Route } from "next";
import NextForm from "next/form";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useAppForm } from "@/hooks/app-form";
import { useTranslation } from "@/i18n/client";

import Button from "../Button/Button";
import { Option } from "../ObjectSelect/ObjectSelect";

import styles from "./SearchForm.module.scss";
import { Include, Keywords, Query, Ranges } from "./SearchForm.schema";

type ViewOption = Option;

export default function SearchForm<
	TKeywords extends Keywords = Keywords,
	TRanges extends Ranges = Ranges,
	TInclude extends Include = Include,
	TQuery extends Query<TKeywords, TRanges, TInclude> = Query<
		TKeywords,
		TRanges,
		TInclude
	>
>({
	className,
	hideExpand = false,
	query
}: {
	className?: string;
	hideExpand?: boolean;
	query: TQuery;
}) {
	const { t } = useTranslation("component-search-form");

	const pathname = usePathname();

	const viewOptions: Array<ViewOption> = [{ id: "list" }, { id: "table" }];

	const form = useAppForm({
		defaultValues: {
			q: query.query,
			v: query.view,
			e: query.expand
		}
	});

	useEffect(() => {
		form.reset({
			q: query.query,
			v: query.view,
			e: query.expand
		});
	}, [query.query, query.view, query.expand]);

	return (
		<NextForm
			action={"" as Route}
			className={classNames(styles.form, className)}
		>
			<form.AppField name="q">
				{(field) => (
					<field.TextField
						className={styles.query}
						label={t("query.label")}
						type="search"
					/>
				)}
			</form.AppField>

			<form.AppField name="v">
				{(field) => (
					<field.SelectField
						className={styles.view}
						label={t("view.label")}
						options={viewOptions}
						serialize={(option) => option.id}
					>
						{(option) =>
							t("view.options.label", { context: option.id })
						}
					</field.SelectField>
				)}
			</form.AppField>

			{hideExpand ? null : (
				<form.AppField name="e">
					{(field) => (
						<field.CheckboxField
							className={styles.expand}
							label={t("expand.label")}
						/>
					)}
				</form.AppField>
			)}

			<Button className={styles.submit} type="submit" variant="primary">
				{t("submit.label")}
			</Button>

			<Button
				className={styles.reset}
				onClick={() => {
					window.location.href = pathname;
				}}
				type="reset"
				variant="secondary"
			>
				{t("reset.label")}
			</Button>
		</NextForm>
	);
}
