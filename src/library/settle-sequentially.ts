/**
 * Runs each mapper sequentially, waiting for one promise to settle before
 * starting the next, and returns the settled results in input order.
 */
export const settleSequentially = <TValue, TResult>(
	values: ReadonlyArray<TValue>,
	mapper: (value: TValue) => Promise<TResult>
): Promise<Array<PromiseSettledResult<TResult>>> =>
	values.reduce<Promise<Array<PromiseSettledResult<TResult>>>>(
		(memo, value) =>
			memo.then(async (results) => [
				...results,
				(await Promise.allSettled([mapper(value)]))[0]
			]),
		Promise.resolve([])
	);
