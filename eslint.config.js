import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'

const modulos = ['inicio', 'mantenimiento', 'compras', 'inventario', 'ventas', 'reportes']
const puertaPublica = {
  regex: '(?:^|/)modulos/[^/]+/(?!index(?:\\.ts)?$).+',
  message: 'Importa cada módulo por su index.ts público.',
}

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
      'no-restricted-imports': ['error', { patterns: [puertaPublica] }],
    },
  },
  { files: ['*.js'], languageOptions: { globals: globals.node } },
  ...modulos.map((modulo) => ({
    files: [`src/modulos/${modulo}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': ['error', { patterns: [puertaPublica, {
        regex: `(?:^|/)(?:${modulos.filter((otro) => otro !== modulo).join('|')})/(?!index(?:\\.ts)?$).+`,
        message: 'Entre módulos solo se permite importar su index.ts público, también en rutas relativas.',
      }] }],
    },
  })),
)
