import React, { createContext, useContext, useEffect, useState } from "react"
import { getVoyagesInterurbains } from "../components/Api/listVoyageService"

const ListVoyageContext = createContext(null)
const initialState = { voyages: [], loading: true, error: "" }

export const ListVoyageProvider = ({ children }) => {
  const [state, setState] = useState(initialState)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    getVoyagesInterurbains({ signal }).then(voyages => {
      if (!signal.aborted) setState({ voyages, loading: false, error: "" })
    }).catch(error => {
      if (!signal.aborted) setState({
        voyages: [],
        loading: false,
        error: error.response?.data?.message || error.message || "Impossible de charger les voyages."
      })
    })

    return () => controller.abort()
  }, [revision])

  const reload = () => {
    setState(initialState)
    setRevision(value => value + 1)
  }

  return <ListVoyageContext.Provider value={{ ...state, reload }}>{children}</ListVoyageContext.Provider>
}

export const useVoyagesInterurbains = () => {
  const context = useContext(ListVoyageContext)
  if (!context) throw new Error("useVoyagesInterurbains doit être utilisé dans ListVoyageProvider.")
  return context
}
