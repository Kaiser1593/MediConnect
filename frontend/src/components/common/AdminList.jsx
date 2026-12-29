// src/components/common/AdminList.jsx
// Panneau commun aux listes de l'administration : filtre, tableau,
// chargement, liste vide et pagination.

import DataTable from "./DataTable";
import EmptyState from "./EmptyState";
import Loading from "./Loading";
import Message from "./Message";
import Pagination from "./Pagination";

function AdminList({ list, caption, summary, columns, emptyTitle, filter }) {
  return (
    <>
      <Message>{list.error}</Message>

      <section className="panel">
        <div className="panel-heading">
          <h2>{summary}</h2>
          {filter}
        </div>

        {list.isLoading ? (
          <Loading />
        ) : list.rows.length === 0 ? (
          !list.error && <EmptyState title={emptyTitle} />
        ) : (
          <DataTable caption={caption} columns={columns} rows={list.rows} />
        )}

        <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />
      </section>
    </>
  );
}

export default AdminList;
