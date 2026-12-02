import api from "../../services/api/urbainApi"
import { getUrbainProfile, getUrbainToken, getUrbainVersion } from "../../services/auth/tokenStorage"
import { AGENCY_MANAGER, getUrbainRole } from "../../services/auth/roles"

export const getVoyagesInterurbains = async ({ signal } = {}) => {
  const { user, agent, agency } = getUrbainProfile()
  const role = getUrbainRole(user, agent)
  if (!getUrbainToken() || !["admin", AGENCY_MANAGER].includes(role)) {
    throw new Error("Vous n’avez pas accès aux voyages interurbains.")
  }

  const agencyId = Number(agency?.id)
  if (role === AGENCY_MANAGER && (!Number.isSafeInteger(agencyId) || agencyId <= 0)) {
    throw new Error("Un chef d’agence rattaché à une agence est requis.")
  }

  const version = getUrbainVersion()
  const { data: body } = await api.get("/resource/interurbain/voyages", { signal, _sessionVersion: version })
  if (version !== getUrbainVersion()) throw new Error("Session terminée.")
  if (Number(body?.code) !== 200) throw new Error(body?.message || "Impossible de récupérer les voyages interurbains.")
  if (!Array.isArray(body.data?.voyages)) throw new Error("La liste des voyages interurbains est invalide.")

  const voyages = body.data.voyages.filter(item => item?.voyage?.id != null)
  return role === AGENCY_MANAGER
    ? voyages.filter(item => Number(item.voyage.agence?.id) === agencyId)
    : voyages
}
