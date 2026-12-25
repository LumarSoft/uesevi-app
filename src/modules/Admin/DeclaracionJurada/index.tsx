"use client";

import SearchCard from "./components/Search/SearchCard";
import { IEmpresa } from "@/shared/types/Querys/IEmpresa";
import { DataTable } from "./components/Table/Data-Table";
import { createColumns } from "./components/Table/columns";
import { IDeclaracion } from "@/shared/types/Querys/IDeclaracion";
import { useEffect, useState } from "react";

export default function DeclaracionesModule({
  companies,
  statements,
  refreshStatements,
}: {
  companies: IEmpresa[];
  statements: IDeclaracion[];
  refreshStatements: () => Promise<void>;
}) {
  const [statementsState, setStatementsState] =
    useState<IDeclaracion[]>(statements);

  useEffect(() => {
    // Recuperar estado desde sessionStorage si existe
    const savedState = sessionStorage.getItem("searchState");
    if (savedState) {
      const { filteredStatements } = JSON.parse(savedState);
      const idsFiltrados = new Set(
        filteredStatements.map((filtered: IDeclaracion) => filtered.id)
      );
      // Las filas recién traídas y no las guardadas: si la empresa se eliminó
      // después de buscar, la copia guardada no tiene la leyenda.
      setStatementsState(
        statements.filter((statement) => idsFiltrados.has(statement.id))
      );
    } else {
      // Si no hay filtros guardados, usar todos los statements
      setStatementsState(statements);
    }
  }, [statements]);

  const changeState = (updatedItem: IDeclaracion) => {
    const newData = statementsState.map((item) =>
      item.id === updatedItem.id ? updatedItem : item
    );
    setStatementsState(newData);

    const savedState = sessionStorage.getItem("searchState");
    if (savedState) {
      const parsedState = JSON.parse(savedState);
      const updatedFilteredStatements = parsedState.filteredStatements.map(
        (item: IDeclaracion) =>
          item.id === updatedItem.id ? updatedItem : item
      );
      sessionStorage.setItem(
        "searchState",
        JSON.stringify({
          ...parsedState,
          filteredStatements: updatedFilteredStatements,
        })
      );
    }
  };

  const deleteStatement = (id: number) => {
    const newData = statementsState.filter((item) => item.id !== id);
    setStatementsState(newData);

    const savedState = sessionStorage.getItem("searchState");
    if (savedState) {
      const parsedState = JSON.parse(savedState);
      const updatedFilteredStatements = parsedState.filteredStatements.filter(
        (item: IDeclaracion) => item.id !== id
      );
      sessionStorage.setItem(
        "searchState",
        JSON.stringify({
          ...parsedState,
          filteredStatements: updatedFilteredStatements,
        })
      );
    }
  };

  const columns = createColumns(changeState, deleteStatement);

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">
            Declaraciones Juradas
          </h2>
        </div>
        <SearchCard
          companies={companies}
          statements={statements}
          setStatementsState={setStatementsState}
          refreshStatements={refreshStatements}
        />
        <DataTable columns={columns} data={statementsState || []} />
      </div>
    </div>
  );
}
