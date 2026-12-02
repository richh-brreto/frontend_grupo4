import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import Button from '../layout/Button';
import ButtonContainer from '../layout/ButtonContainer';
import Container from '../layout/Container';
import { useProfessores } from './components/useProfessores';
import ProfessorCard from './components/ProfessorCard';
import AddProfessorModal from './components/AddProfessorModal';
import EditProfessorModal from './components/EditProfessorModal';
import ProfessorProfileModal from './components/ProfessorProfileModal';
import mostrarCodigoAcesso from '../../utils/mostrarCodigoAcesso';
import { useUsuarioAtual } from '../../utils/permissions';
import mostrarSucesso from '../../utils/mostrarSucesso';
import '../agenda/Agenda.css';
import './Professors.css';



const normalizar = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const ehAdministradorDoSistema = (professor) =>
  String(professor?.id) === '1';

export default function Professors() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filtroUrl = searchParams.get('filtro');
  const filtroInicial = filtroUrl === 'inativos' ? 'inativos' : 'ativos';

  const { professorId, ehAdministrador } = useUsuarioAtual();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedProfessor, setSelectedProfessor] = useState(null);
  const [professorProfile, setProfessorProfile] = useState(null);
  const [busca, setBusca] = useState('');

  const {
    professores,
    loading,
    error,
    filtro,
    setFiltro,
    adicionarProfessor,
    editarProfessor,
    excluirProfessor,
    alternarStatus,
  } = useProfessores(filtroInicial);

  const mudarFiltro = (novoFiltro) => {
    setFiltro(novoFiltro);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (novoFiltro === 'inativos') {
        next.set('filtro', 'inativos');
      } else {
        next.delete('filtro');
      }
      return next;
    });
  };

  if (loading) return <p>Carregando professores...</p>;
  if (error) return <p>Erro ao carregar professores: {error}</p>;

  const buscaNormalizada = normalizar(busca.trim());
  const professoresVisiveis = ehAdministrador
    ? professores
    : professores.filter((professor) => professorId != null
      && String(professor.id) === String(professorId));
  const professoresFiltrados = buscaNormalizada
    ? professoresVisiveis.filter((professor) => normalizar(professor.nome).includes(buscaNormalizada))
    : professoresVisiveis;

  const abrirModalEdicao = (professor) => {
    setSelectedProfessor({ ...professor });
  };

  const salvarNovoProfessor = async (professor) => {
    try {
      const professorCriado = await adicionarProfessor(professor);
      setIsAddModalOpen(false);
      requestAnimationFrame(() => {
        void mostrarCodigoAcesso({
          nome: professorCriado.nome,
          codigoAcesso: professorCriado.codigoAcesso,
        });
      });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Não foi possível cadastrar', text: error.message || 'Tente novamente.', confirmButtonColor: '#0f1f3f' });
      throw error;
    }
  };

  const salvarEdicaoProfessor = async (dados) => {
    try {
      await editarProfessor({ ...selectedProfessor, ...dados });
      setSelectedProfessor(null);
      await mostrarSucesso({ title: 'Professor atualizado!', text: 'As alterações foram salvas com sucesso.' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Não foi possível salvar', text: error.response?.data?.message || error.message || 'Tente novamente.', confirmButtonColor: '#0f1f3f' });
      throw error;
    }
  };

  const excluirProfessorComConfirmacao = async () => {
    if (ehAdministradorDoSistema(selectedProfessor)) return;

    const resultado = await Swal.fire({ icon: 'warning', title: 'Excluir professor?', text: `Tem certeza que deseja excluir o professor "${selectedProfessor.nome}"? Essa ação não pode ser desfeita.`, showCancelButton: true, confirmButtonText: 'Sim, excluir', cancelButtonText: 'Cancelar', confirmButtonColor: '#b91c1c', cancelButtonColor: '#64748b' });
    if (!resultado.isConfirmed) return;
    try {
      await excluirProfessor(selectedProfessor.id);
      setSelectedProfessor(null);
      await mostrarSucesso({ title: 'Professor excluído!', text: 'O professor foi removido com sucesso.' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Não foi possível excluir', text: error.message || 'Tente novamente.', confirmButtonColor: '#0f1f3f' });
    }
  };

  return (
    <>
        <div className="agenda-panel">
          <div className="agenda-topbar">
            <div>
              <h1>Professores</h1>
            </div>
            <ButtonContainer>
              <input
                type="text"
                placeholder="Buscar professor por nome..."
                aria-label="Buscar professor por nome"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                className="professor-search-input"
              />
              <div className="filter-segment" role="group" aria-label="Filtrar professores por status">
                <Button variant={filtro === 'ativos' ? 'primary' : 'secondary'} aria-pressed={filtro === 'ativos'} onClick={() => mudarFiltro('ativos')}>
                  Ativos
                </Button>
                <Button variant={filtro === 'inativos' ? 'primary' : 'secondary'} aria-pressed={filtro === 'inativos'} onClick={() => mudarFiltro('inativos')}>
                  Inativos
                </Button>
              </div>
              {ehAdministrador && (
                <Button variant="primary" onClick={() => setIsAddModalOpen(true)}>Adicionar professor</Button>
              )}
            </ButtonContainer>
          </div>

          <div className="agenda-frame">
            <Container
              items={professoresFiltrados}
              className="professors-grid"
              getItemKey={(professor) => professor.id}
              renderItem={(professor) => (
                <ProfessorCard
                  professor={professor}
                  onEditar={abrirModalEdicao}
                  onVerPerfil={setProfessorProfile}
                  onAlternarStatus={(item) => {
                    if (!ehAdministradorDoSistema(item)) alternarStatus(item);
                  }}
                  isSystemAdmin={ehAdministradorDoSistema(professor)}
                />
              )}
            />
          </div>
        </div>

      {ehAdministrador && isAddModalOpen && (
        <AddProfessorModal
          onClose={() => setIsAddModalOpen(false)}
          onSave={salvarNovoProfessor}
        />
      )}

      {selectedProfessor && (
        <EditProfessorModal
          professor={selectedProfessor}
          onChange={setSelectedProfessor}
          onClose={() => setSelectedProfessor(null)}
          onSave={salvarEdicaoProfessor}
          onDelete={ehAdministradorDoSistema(selectedProfessor) ? undefined : excluirProfessorComConfirmacao}
        />
      )}

      {professorProfile && (
        <ProfessorProfileModal professor={professorProfile} onClose={() => setProfessorProfile(null)} />
      )}

    </>
  );
}
