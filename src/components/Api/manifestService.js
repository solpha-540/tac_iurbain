import api from "../../services/api/urbainApi"
import { getUrbainProfile, getUrbainToken, getUrbainVersion } from "../../services/auth/tokenStorage"
import { AGENCY_MANAGER, getUrbainRole } from "../../services/auth/roles"

export const getManifestes = async ({ signal } = {}) => {
  const { user, agent, agency } = getUrbainProfile()
  const role = getUrbainRole(user, agent)
  if (!getUrbainToken() || !["admin", AGENCY_MANAGER].includes(role)) {
    throw new Error("Vous n’avez pas accès aux manifestes.")
  }
  const id = Number(agency?.id)
  if (role === AGENCY_MANAGER && (!Number.isSafeInteger(id) || id <= 0)) {
    throw new Error("Un chef d’agence rattaché à une agence est requis.")
  }
  const version = getUrbainVersion()
  const { data: body } = await api.get("/resource/interurbain/voyages/manifeste", { signal, _sessionVersion: version })
  if (version !== getUrbainVersion()) throw new Error("Session terminée.")
  if (Number(body?.code) !== 200) throw new Error(body?.message || "Impossible de récupérer les manifestes.")
  if (!Array.isArray(body.data?.manifestes)) throw new Error("La liste des manifestes est invalide.")
  const manifestes = body.data.manifestes.filter(item => item?.voyage?.id != null)
  if (role === "admin") return manifestes
  return manifestes.filter(item => Number(item?.voyage?.agence?.id) === id)
}
