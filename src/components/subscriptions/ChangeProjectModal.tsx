import { useEffect, useState } from 'react';
import { Alert, Button, Label, Modal, Select, Spinner } from 'flowbite-react';
import { SubscriptionSummary, updateSubscriptionProject } from '../../utils/api/subscriptionService';
import { fetchProjects } from '../../utils/api/projectService';

interface ChangeProjectModalProps {
  subscription: SubscriptionSummary;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ProjectOption {
  id: number;
  name: string;
  status?: string;
}

const ChangeProjectModal = ({
  subscription,
  open,
  onClose,
  onSuccess
}: ChangeProjectModalProps) => {
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [selectedProject, setSelectedProject] = useState<string>(
    subscription.project_id ? String(subscription.project_id) : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        setLoadingProjects(true);
        const projectData = await fetchProjects();
        // Only ongoing projects accept donations; keep the current one so it stays selected
        setProjects(
          projectData.filter(
            (p: ProjectOption) => p.status === 'ongoing' || p.id === subscription.project_id
          )
        );
      } catch (err) {
        console.error('Failed to load projects', err);
      } finally {
        setLoadingProjects(false);
      }
    };

    if (open) {
      loadProjects();
    }
  }, [open, subscription.project_id]);

  useEffect(() => {
    setSelectedProject(subscription.project_id ? String(subscription.project_id) : '');
  }, [subscription]);

  const handleSave = async () => {
    try {
      setLoading(true);
      setError(null);
      const projectId = selectedProject === '' ? null : Number(selectedProject);
      await updateSubscriptionProject(subscription.id, projectId);
      onSuccess();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update project';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={open} size="md" onClose={loading ? undefined : onClose} popup>
      <Modal.Header />
      <Modal.Body>
        <div className="space-y-4">
          <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
              Change associated project
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {subscription.donor_name} — current project: {subscription.project_name || 'None'}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-select">Select project</Label>
            {loadingProjects ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Spinner size="sm" /> Loading projects...
              </div>
            ) : (
              <Select
                id="project-select"
                value={selectedProject}
                onChange={(event) => setSelectedProject(event.target.value)}
              >
                <option value="">No project (general fund)</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </Select>
            )}
          </div>

          {error && (
            <Alert color="failure">
              {error}
            </Alert>
          )}

          <div className="flex justify-end gap-3">
            <Button color="light" onClick={onClose} disabled={loading}>
              Close
            </Button>
            <Button color="blue" onClick={handleSave} isProcessing={loading}>
              Save changes
            </Button>
          </div>
        </div>
      </Modal.Body>
    </Modal>
  );
};

export default ChangeProjectModal;
