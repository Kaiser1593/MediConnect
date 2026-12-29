// src/components/common/DataTable.jsx
// Vrai <table> (lisible par un lecteur d'écran). Quand la place
// manque, chaque ligne devient un bloc et data-label reprend l'intitulé de la colonne.
//
// columns : [{ label, render: (ligne) => contenu, isTitle, isAction }]

function DataTable({ caption, columns, rows, getKey = (row) => row.id }) {
  return (
    <div className="data-table-container">
      <table className="data-table">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map(({ label, isAction }) => (
              <th key={label} scope="col" className={isAction ? "cell-action" : undefined}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getKey(row)}>
              {columns.map(({ label, render, isTitle, isAction }) =>
                isTitle ? (
                  <th key={label} scope="row">
                    {render(row)}
                  </th>
                ) : (
                  <td
                    key={label}
                    data-label={isAction ? undefined : label}
                    className={isAction ? "cell-action" : undefined}
                  >
                    {render(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
