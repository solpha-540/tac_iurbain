import React, { createContext, useContext, useEffect, useState } from "react"
import { getManifestes } from "../components/Api/manifestService"

const ManifestContext = createContext(null)
const initial = { manifestes: [], loading: true, error: "" }

export const ManifestProvider = ({ children }) => {
  const [state, setState] = useState(initial)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    getManifestes({ signal }).then(manifestes => {
      if (!signal.aborted) setState({ manifestes, loading: false, error: "" })
    }).catch(error => {
      if (!signal.aborted) setState({
        manifestes: [],
        loading: false,
        error: error.response?.data?.message || error.message
      })
    })
    return () => controller.abort()
  }, [revision])

  const reload = () => {
    setState(initial)
    setRevision(value => value + 1)
  }
  return <ManifestContext.Provider value={{ ...state, reload }}>{children}</ManifestContext.Provider>
}

export const useManifestes = () => useContext(ManifestContext)
