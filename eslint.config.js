import config from "@cyco130/eslint-config/react";

/** @type {typeof config} */
export default [
	...config,
	{
		ignores: ["dist/", "node_modules/", ".wrangler/"],
	},
	{
		// eslint-plugin-react can't detect the version with ESLint 10: it calls a
		// function that ESLint removed. Preact 11 has the API of React 19.
		settings: { react: { version: "19.0" } },
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
	},
];
