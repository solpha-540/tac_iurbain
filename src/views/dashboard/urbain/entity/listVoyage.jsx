import React, { useMemo, useState } from "react"
import { useSelector } from "react-redux"
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardTitle, FormGroup, Input, Label, Spinner } from "reactstrap"
import { RefreshCw, Search } from "react-feather"
import BusinessTable from "../../../../components/urbain/BusinessTable"
import SearchInput from "../../../../components/urbain/SearchInput"
import WorkspacePage from "../../../../components/urbain/WorkspacePage"
import { ListVoyageProvider, useVoyagesInterurbains } from "../../../../contexts/listVoyageContext"
import { AGENCY_MANAGER } from "../../../../services/auth/roles"

const personName = person => [person?.nom, person?.post_nom, person?.prenom].filter(Boolean).join(" ") || "—"
const lineName = line => line?.principale?.libelle || line?.secondaire?.libelle || "—"
const dateTime = value => value?.replace(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2}).*$/, "$3/$2/$1 à $4") || "—"
const labels = { STARTED: "En cours", ENDED: "Terminé", FINISHED: "Terminé", CANCELLED: "Annulé" }
const colors = { STARTED: "success", ENDED: "secondary", FINISHED: "secondary", CANCELLED: "danger" }

const VoyageTable = ({ isAdmin }) => {
  const { voyages, loading, error, reload } = useVoyagesInterurbains()
  const [search, setSearch] = useState("")
  const [agencyId, setAgencyId] = useState("")
  const agencies = useMemo(() => {
    const values = new Map()
    voyages.forEach(({ voyage }) => {
      if (voyage.agence?.id != null) values.set(String(voyage.agence.id), voyage.agence.libelle || `Agence nº ${voyage.agence.id}`)
    })
    return Array.from(values, ([id, label]) => ({ id, label }))
  }, [voyages])
  const activeAgency = agencies.some(agency => agency.id === agencyId) ? agencyId : ""
  const rows = useMemo(() => voyages
    .filter(({ voyage }) => !activeAgency || String(voyage.agence?.id) === activeAgency)
    .map(({ voyage, totaux, compteurs }) => {
      const counts = totaux || compteurs || {}
      return {
        id: voyage.id,
        _agency: voyage.agence?.libelle || "—",
        _bus: voyage.bus?.num_bus || voyage.bus?.id || "—",
        _line: lineName(voyage.tarif?.ligne),
        _start: dateTime(voyage.date_debut_reelle),
        _driver: personName(voyage.agents?.debut),
        _status: voyage.status || "—",
        _people: counts.personnes ?? 0,
        _bags: counts.bagages_enregistres_voyage ?? 0,
        _weight: counts.poids_bagages_enregistres_voyage ?? "0.000"
      }
    }), [voyages, activeAgency])
  const filteredRows = rows.filter(row => Object.values(row).some(value => String(value).toLowerCase().includes(search.toLowerCase())))
  const columns = useMemo(() => [
    { name: "Voyage", selector: "id", sortable: true, width: "90px" },
    ...(isAdmin ? [{ name: "Agence", selector: "_agency", sortable: true, minWidth: "150px" }] : []),
    { name: "Bus", selector: "_bus", sortable: true, width: "100px" },
    { name: "Trajet", selector: "_line", sortable: true, minWidth: "170px" },
    { name: "Départ réel", selector: "_start", sortable: true, minWidth: "165px" },
    { name: "Conducteur", selector: "_driver", sortable: true, minWidth: "190px" },
    { name: "Personnes", selector: "_people", sortable: true, width: "115px" },
    { name: "Bagages", selector: "_bags", sortable: true, width: "105px" },
    { name: "Poids", selector: "_weight", sortable: true, width: "95px", cell: row => `${row._weight} kg` },
    { name: "Statut", selector: "_status", sortable: true, minWidth: "115px", cell: row => <Badge color={colors[row._status] || "light-primary"}>{labels[row._status] || row._status}</Badge> }
  ], [isAdmin])

  return <Card>
    <CardHeader className="d-flex flex-wrap justify-content-between align-items-center">
      <CardTitle tag="h4">Voyages interurbains</CardTitle>
      <Button.Ripple color="primary" outline size="sm" onClick={reload} disabled={loading}>
        <RefreshCw size={15} className="mr-50" />Actualiser
      </Button.Ripple>
    </CardHeader>
    <CardBody>
      {error && <Alert color="danger" role="alert">{error}</Alert>}
      <div className="row align-items-end mb-1">
        {isAdmin && <FormGroup className="col-12 col-md-4 mb-0">
          <Label for="voyage-agency">Agence</Label>
          <Input id="voyage-agency" type="select" value={activeAgency} onChange={event => setAgencyId(event.target.value)} disabled={loading}>
            <option value="">Toutes les agences</option>
            {agencies.map(agency => <option key={agency.id} value={agency.id}>{agency.label}</option>)}
          </Input>
        </FormGroup>}
        <div className="position-relative has-icon-left col-12 col-md-4 ml-auto">
          <SearchInput value={search} onChange={event => setSearch(event.target.value)} placeholder="Rechercher un voyage" aria-label="Rechercher un voyage" />
          <div className="form-control-position"><Search size={15} /></div>
        </div>
      </div>
      <BusinessTable data={filteredRows} columns={columns} noHeader pagination progressPending={loading} progressComponent={<Spinner color="primary" className="my-2" />} noDataComponent={error ? "Liste indisponible." : "Aucun voyage interurbain trouvé."} />
    </CardBody>
  </Card>
}

const ListVoyage = () => {
  const role = useSelector(state => state.auth.login.userRole)
  const isAdmin = role === "admin"
  return <WorkspacePage title="Voyages interurbains" description="Suivez les voyages, passagers et bagages enregistrés." category="Transport" links={[{ label: "Accueil", to: isAdmin ? "/dashboard" : "/accueil-agence" }]}>
    <ListVoyageProvider key={role}><VoyageTable isAdmin={isAdmin} /></ListVoyageProvider>
  </WorkspacePage>
}

export default ListVoyage
