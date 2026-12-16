// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import React, { useState, useEffect } from 'react';
import CardBox from '../../components/shared/CardBox';
import axios from 'axios';
import { Alert, Badge, Modal, Button, Select, TextInput, Label, ToggleSwitch } from 'flowbite-react';
import { TbEdit, TbTrash, TbFileText, TbRestore } from 'react-icons/tb';
import { Project, ProjectStatus } from '../../types/types/types'; // ✅ adjust path

import {
  fetchProjects,
  createProject,
  updateProject,
  deleteProject,
  restoreProject,
} from '../../utils/api/projectsService';

// Statuses that can be chosen in the forms. 'deleted' is only set with the bin icon.
const PROJECT_STATUSES: { value: ProjectStatus; label: string; help: string; color: string }[] = [
  { value: 'draft', label: 'Draft', help: 'still being worked on, not on the website', color: 'gray' },
  { value: 'upcoming', label: 'Upcoming', help: 'planned, not on the website yet', color: 'warning' },
  { value: 'ongoing', label: 'Ongoing', help: 'on the website and accepting donations', color: 'success' },
  { value: 'completed', label: 'Completed', help: 'finished, not on the website', color: 'info' },
  { value: 'cancelled', label: 'Cancelled', help: 'will not go ahead, not on the website', color: 'failure' },
];

// Dropdown value that switches the category field to free text
const NEW_CATEGORY = '__new__';

const StatusBadge = ({ status }: { status?: ProjectStatus }) => {
  if (status === 'deleted') return <Badge color="dark">Deleted</Badge>;
  const match = PROJECT_STATUSES.find((s) => s.value === status);
  return match ? <Badge color={match.color}>{match.label}</Badge> : null;
};

const getErrorMessage = (err: unknown) =>
  (axios.isAxiosError(err) && err.response?.data?.error) || 'Something went wrong. Please try again.';

const Projects = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [categoryChoice, setCategoryChoice] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [showViewModal, setShowViewModal] = useState(false);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);

  const handleOpenView = (project: Project) => {
    setSelectedProject(project);
    setCurrentMediaIndex(0); // start slideshow at first image
    setShowViewModal(true);
  };

  const handlePrevMedia = () => {
    if (!selectedProject?.media) return;
    setCurrentMediaIndex((prev) => (prev === 0 ? selectedProject.media.length - 1 : prev - 1));
  };

  const handleNextMedia = () => {
    if (!selectedProject?.media) return;
    setCurrentMediaIndex((prev) => (prev === selectedProject.media.length - 1 ? 0 : prev + 1));
  };

  //   const handleSelectMedia = (index: number) => {
  //     setCurrentMediaIndex(index);
  //   };

  const [loading, setLoading] = useState(true);
  const [loadingBtn, setLoadingBtn] = useState(false);

  const [selectedProject, setSelectedProject] = useState<any>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const data = await fetchProjects();
      setProjects(data);
    } catch (err) {
      console.error('Error fetching projects:', err);
    } finally {
      setLoading(false);
    }
  };

  // CREATE a Project
  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);

    try {
      setLoadingBtn(true);
      setFormError(null);

      // Send to backend
      const newProject = await createProject(formData);

      // Update local state
      setProjects((prev) => [...prev, newProject]);
      setShowCreateModal(false);
    } catch (err) {
      console.error('Error adding project:', err);
      setFormError(getErrorMessage(err));
    } finally {
      loadProjects();
      setLoadingBtn(false);
    }
  };

  // UPDATE a Project
  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;

    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);

    // Include media marked for removal
    if (selectedProject.mediaToRemove && selectedProject.mediaToRemove.length > 0) {
      selectedProject.mediaToRemove.forEach((url: string) => {
        formData.append('remove_media', url);
      });
    }

    // Only append **new files** from input
    const mediaInput = form.querySelector('input[name="media"]') as HTMLInputElement;
    if (mediaInput?.files?.length) {
      Array.from(mediaInput.files).forEach((file) => {
        formData.append('media', file);
      });
    }

    try {
      setLoadingBtn(true);
      setFormError(null);

      const updatedProject = await updateProject(selectedProject.id, formData);

      // Update local state correctly
      setProjects((prev) =>
        prev.map((p) => (p.id === selectedProject.id ? updatedProject : p))
      );

      // Reset media input & mediaToRemove
      if (mediaInput) mediaInput.value = '';
      setSelectedProject((prev: any) => ({
        ...prev,
        mediaToRemove: [],
        media: updatedProject.media, // sync with updated media from API
      }));

      setShowEditModal(false);
    } catch (err) {
      console.error('Error updating project:', err);
      setFormError(getErrorMessage(err));
    } finally {
      loadProjects();
      setLoadingBtn(false);
    }
  };






  const handleDeleteProject = async () => {
    if (!selectedProject) return;
    try {
      setLoadingBtn(true);
      setFormError(null);
      await deleteProject(selectedProject.id);
      setShowDeleteConfirm(false);
    } catch (err) {
      console.error('Error deleting project:', err);
      setFormError(getErrorMessage(err));
    } finally {
      loadProjects();
      setLoadingBtn(false);
    }
  };

  const handleRestoreProject = async (id: number) => {
    try {
      setPageError(null);
      await restoreProject(id);
    } catch (err) {
      console.error('Error restoring project:', err);
      setPageError(getErrorMessage(err));
    } finally {
      loadProjects();
    }
  };

  const deletedCount = projects.filter((p) => p.status === 'deleted').length;
  const visibleProjects = projects.filter((p) => (p.status === 'deleted') === showDeleted);

  // Existing categories, ignoring case and surrounding spaces, as suggestions for new projects
  const categoryOptions = Array.from(
    new Map(
      projects
        .filter((p) => p.status !== 'deleted')
        .map((p) => p.category?.trim())
        .filter((c): c is string => Boolean(c))
        .map((c) => [c.toLowerCase(), c] as const)
    ).values()
  ).sort((a, b) => a.localeCompare(b));

  if (loading) return <p>Loading projects...</p>;

  return (
    <CardBox>
      <div className="flex justify-between items-center mb-6">
        <h5 className="card-title">Manage Projects</h5>
        <div className="flex items-center gap-4">
          <ToggleSwitch
            checked={showDeleted}
            label={`Show deleted (${deletedCount})`}
            onChange={setShowDeleted}
          />
          <Button
            onClick={() => {
              setFormError(null);
              setCategoryChoice('');
              setShowCreateModal(true);
            }}
          >
            Create New Project
          </Button>
        </div>
      </div>

      {pageError && (
        <Alert color="failure" className="mb-6">
          {pageError}
        </Alert>
      )}

      {visibleProjects.length === 0 && (
        <p className="text-sm text-gray-600">
          {showDeleted ? 'No deleted projects.' : 'No projects yet.'}
        </p>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {visibleProjects.map((project) => (
          <div
            key={project.id}
            className="rounded-xl shadow-md bg-white dark:bg-darkgray p-4 relative cursor-pointer hover:shadow-lg transition"
            onClick={() => handleOpenView(project)} // opens the full-screen modal
          >
            {/* Cover Image */}
            {project.cover_image && (
              <img
                src={project.cover_image}
                alt={project.name}
                className="rounded-md mb-4 w-full h-48 object-cover"
              />
            )}

            <div className="flex items-start justify-between gap-2 mb-2">
              <h5 className="text-lg font-semibold">{project.name}</h5>
              <StatusBadge status={project.status} />
            </div>
            <p className="text-sm mb-2">{project.description}</p>

            {project.category && (
              <p className="text-xs text-gray-600 mb-2">Category: {project.category}</p>
            )}

            {project.donation_goal !== undefined && (
              <p className="text-sm font-bold mb-1">Goal: ${project.donation_goal}</p>
            )}
            {project.donation_raised !== undefined && (
              <p className="text-sm text-green-600 mb-2">Raised: ${project.donation_raised}</p>
            )}

            {project.media && project.media.length > 0 && (
              <div className="flex gap-2 flex-wrap mb-2">
                {project.media.map((file, idx) => (
                  <img
                    key={idx}
                    src={file}
                    alt="media"
                    className="w-20 h-20 object-cover rounded"
                  />
                ))}
              </div>
            )}

            {/* Admin Actions */}
            <div className="flex justify-between items-center">
              <div className="flex gap-2">
                {project.status === 'deleted' ? (
                  <Button
                    size="xs"
                    color="light"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      handleRestoreProject(project.id);
                    }}
                  >
                    <TbRestore className="mr-1" size={16} /> Restore as draft
                  </Button>
                ) : (
                  <>
                    <TbEdit
                      className="text-blue-600 cursor-pointer"
                      size={20}
                      onClick={(e) => {
                        e.stopPropagation(); // prevent modal open
                        setSelectedProject({
                          ...project,
                          mediaToRemove: [],
                          nextStatus: project.status,
                        });
                        setFormError(null);
                        setShowEditModal(true);
                      }}
                    />
                    <TbTrash
                      className="text-red-600 cursor-pointer"
                      size={20}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProject(project);
                        setFormError(null);
                        setShowDeleteConfirm(true);
                      }}
                    />
                  </>
                )}
                {/* Show PDF if available */}
                {project.pdf_document && (
                  <TbFileText
                    className="text-green-600 cursor-pointer"
                    size={20}
                    onClick={(e) => {
                      e.stopPropagation();
                      // Use encodeURI to handle full URL
                      const pdfUrl = encodeURI(project.pdf_document ?? "");
                      window.open(pdfUrl, "_blank");
                    }}
                    title="View Project PDF"
                  />
                )}


              </div>
            </div>

          </div>
        ))}
      </div>

      {/* Create Modal */}
      <Modal show={showCreateModal} size="6xl" onClose={() => setShowCreateModal(false)}>
        <Modal.Header>Create New Project</Modal.Header>
        <Modal.Body>
          <form onSubmit={handleAddProject} className="grid grid-cols-12 gap-6">
            <div className="col-span-12 flex flex-col gap-4">
              {/* Title */}
              <div>
                <Label htmlFor="name" value="Title" />
                <TextInput id="name" name="name" placeholder="Enter project title" required />
              </div>

              {/* Description */}
              <div>
                <Label htmlFor="description" value="Description (Teaser)" />
                <textarea
                  id="description"
                  name="description"
                  placeholder="Enter project teaser (3-4 lines)"
                  required
                  className="block w-full rounded border border-gray-300 text-sm text-gray-900 bg-gray-50"
                  rows={4}
                />
              </div>

              {/* Details (Markdown) */}
              <div>
                <Label htmlFor="details" value="Details (Markdown)" />
                <textarea
                  id="details"
                  name="details"
                  placeholder="Enter full project details in Markdown format"
                  className="block w-full rounded border border-gray-300 text-sm text-gray-900 bg-gray-50"
                  rows={12}
                />
              </div>

              {/* Category */}
              <div>
                <Label htmlFor="category" value="Category" />
                {/* Only the field in use has a name, so the form sends a single category */}
                <Select
                  id="category"
                  name={categoryChoice === NEW_CATEGORY ? undefined : 'category'}
                  value={categoryChoice}
                  onChange={(e) => setCategoryChoice(e.target.value)}
                >
                  <option value="">No category</option>
                  {categoryOptions.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                  <option value={NEW_CATEGORY}>+ Add new category</option>
                </Select>
                {categoryChoice === NEW_CATEGORY && (
                  <TextInput
                    name="category"
                    aria-label="New category name"
                    placeholder="Enter new category"
                    className="mt-2"
                    autoFocus
                    required
                  />
                )}
              </div>

              {/* Status */}
              <div>
                <Label htmlFor="status" value="Status" />
                <Select id="status" name="status" defaultValue="draft">
                  {PROJECT_STATUSES.map(({ value, label, help }) => (
                    <option key={value} value={value}>
                      {label} - {help}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Donation Goal + Raised */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="donation_goal" value="Donation Goal" />
                  <TextInput
                    id="donation_goal"
                    name="donation_goal"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="donation_raised" value="Donation Raised" />
                  <TextInput
                    id="donation_raised"
                    name="donation_raised"
                    type="number"
                    step="0.01"
                    defaultValue={0}
                  />
                </div>
              </div>

              {/* Cover Image */}
              <div>
                <Label htmlFor="cover_image" value="Cover Image" />
                <input
                  type="file"
                  id="cover_image"
                  name="cover_image"
                  accept="image/*"
                  className="block w-full text-sm text-gray-900 border border-gray-300 rounded cursor-pointer bg-gray-50"
                />
              </div>

              {/* Media */}
              <div>
                <Label htmlFor="media" value="Media (Images / Videos)" />
                <input
                  type="file"
                  id="media"
                  name="media"
                  accept="image/*,video/*"
                  multiple
                  className="block w-full text-sm text-gray-900 border border-gray-300 rounded cursor-pointer bg-gray-50"
                />
              </div>

              {/* PDF Document */}
              <div>
                <Label htmlFor="pdf_document" value="Project PDF (optional)" />
                <input
                  type="file"
                  id="pdf_document"
                  name="pdf_document"
                  accept="application/pdf"
                  className="block w-full text-sm text-gray-900 border border-gray-300 rounded cursor-pointer bg-gray-50"
                />
                <small className="text-gray-500">Upload a PDF (e.g., project proposal or report).</small>
              </div>


            </div>

            {formError && (
              <Alert color="failure" className="col-span-12">
                {formError}
              </Alert>
            )}

            <div className="col-span-12 flex gap-3">
              <Button type="submit" color="primary" isProcessing={loadingBtn}>
                Create Project
              </Button>
              <Button color="failure" onClick={() => setShowCreateModal(false)}>
                Close
              </Button>
            </div>
          </form>
        </Modal.Body>
      </Modal>

      {/* Edit Modal */}
      <Modal show={showEditModal} size="6xl" onClose={() => setShowEditModal(false)}>
        <Modal.Header>Update Project</Modal.Header>
        <Modal.Body>
          {selectedProject && (
            <form onSubmit={handleUpdateProject} className="grid grid-cols-12 gap-6">
              <div className="col-span-12 flex flex-col gap-4">
                {/* Title */}
                <div>
                  <Label htmlFor="name" value="Title" />
                  <TextInput id="name" name="name" defaultValue={selectedProject.name} required />
                </div>

                {/* Description */}
                <div>
                  <Label htmlFor="description" value="Description (Teaser)" />
                  <textarea
                    id="description"
                    name="description"
                    defaultValue={selectedProject.description}
                    required
                    className="block w-full rounded border border-gray-300 text-sm text-gray-900 bg-gray-50"
                    rows={4}
                  />
                </div>

                {/* Details (Markdown) */}
                <div>
                  <Label htmlFor="details" value="Details (Markdown)" />
                  <textarea
                    id="details"
                    name="details"
                    defaultValue={selectedProject.details || ''}
                    className="block w-full rounded border border-gray-300 text-sm text-gray-900 bg-gray-50"
                    rows={12}
                  />
                </div>

                {/* Category */}
                <div>
                  <Label htmlFor="category" value="Category" />
                  <TextInput
                    id="category"
                    name="category"
                    defaultValue={selectedProject.category || ''}
                  />
                </div>

                {/* Status */}
                <div>
                  <Label htmlFor="status" value="Status" />
                  <Select
                    id="status"
                    name="status"
                    value={selectedProject.nextStatus}
                    onChange={(e) => {
                      const nextStatus = e.target.value;
                      setSelectedProject((prev: any) => ({ ...prev, nextStatus }));
                    }}
                  >
                    {PROJECT_STATUSES.map(({ value, label, help }) => (
                      <option key={value} value={value}>
                        {label} - {help}
                      </option>
                    ))}
                  </Select>
                  {selectedProject.nextStatus !== 'ongoing' &&
                    selectedProject.live_subscriptions > 0 && (
                      <Alert color="warning" className="mt-2">
                        Recurring donations still going to this project:{' '}
                        {selectedProject.live_subscriptions}. Changing the status does not stop them.
                        An admin can move them to another project on the Subscriptions page.
                      </Alert>
                    )}
                </div>

                {/* Donation Goal / Raised */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="donation_goal" value="Donation Goal" />
                    <TextInput
                      id="donation_goal"
                      name="donation_goal"
                      type="number"
                      step="0.01"
                      defaultValue={selectedProject.donation_goal ?? 0}
                    />
                  </div>
                  <div>
                    <Label htmlFor="donation_raised" value="Donation Raised" />
                    <TextInput
                      id="donation_raised"
                      name="donation_raised"
                      type="number"
                      step="0.01"
                      defaultValue={selectedProject.donation_raised ?? 0}
                    />
                  </div>
                </div>

                {/* Cover Image */}
                <div>
                  <Label htmlFor="cover_image" value="Replace Cover Image" />
                  <input
                    type="file"
                    id="cover_image"
                    name="cover_image"
                    accept="image/*"
                    className="block w-full text-sm text-gray-900 border border-gray-300 rounded cursor-pointer bg-gray-50"
                  />
                  <small className="text-gray-500">Leave blank to keep current cover image.</small>
                </div>

                {/* Existing Media */}
                {selectedProject.media && selectedProject.media.length > 0 && (
                  <div className="mb-2">
                    <Label value="Current Media" />
                    <div className="flex flex-wrap gap-2">
                      {selectedProject.media
                        .filter((file: string) => !(selectedProject.mediaToRemove ?? []).includes(file))
                        .map((file: string, idx: number) => (
                          <div key={idx} className="relative">
                            <img
                              src={file}
                              alt="media"
                              className="w-20 h-20 object-cover rounded"
                            />
                            <input type="hidden" name="existing_media[]" value={file} />
                            <button
                              type="button"
                              className="absolute top-0 right-0 bg-red-600 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center"
                              onClick={() => {
                                setSelectedProject((prev: any) => {
                                  const removed = prev.mediaToRemove ?? [];
                                  return {
                                    ...prev,
                                    media: prev.media.filter((m: string) => m !== file),
                                    mediaToRemove: [...removed, file],
                                  };
                                });
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Add New Media */}
                <div>
                  <Label htmlFor="media" value="Add New Media (Images / Videos)" />
                  <input
                    type="file"
                    id="media"
                    name="media"
                    accept="image/*,video/*"
                    multiple
                    className="block w-full text-sm text-gray-900 border border-gray-300 rounded cursor-pointer bg-gray-50"
                  />
                </div>

                {/* PDF Document */}
                <div>
                  <Label htmlFor="pdf_document" value="Replace Project PDF (optional)" />
                  <input
                    type="file"
                    id="pdf_document"
                    name="pdf_document"
                    accept="application/pdf"
                    className="block w-full text-sm text-gray-900 border border-gray-300 rounded cursor-pointer bg-gray-50"
                  />
                  <small className="text-gray-500">Leave blank to keep current PDF.</small>

                  {selectedProject.pdf_document && (
                    <p className="mt-2 text-sm">
                      Current PDF:{" "}
                      <a
                        href={selectedProject.pdf_document}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline"
                      >
                        View Document
                      </a>
                    </p>
                  )}
                </div>
              </div>

              {formError && (
                <Alert color="failure" className="col-span-12">
                  {formError}
                </Alert>
              )}

              {/* Buttons */}
              <div className="col-span-12 flex gap-3">
                <Button type="submit" color="primary" isProcessing={loadingBtn}>
                  Update Project
                </Button>
                <Button color="failure" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </Modal.Body>
      </Modal>


      {showViewModal && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 sm:p-6">
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-6xl h-[90vh] flex flex-col sm:flex-row overflow-y">

            {/* Close Button */}
            <button
              onClick={() => setShowViewModal(false)}
              className="absolute top-4 right-4 text-white bg-red-600 hover:bg-red-700 rounded-full w-8 h-8 flex items-center justify-center z-20"
            >
              ×
            </button>

            {/* Left Column - Project Info */}
            <div className="w-full sm:w-1/2 p-6 overflow-y-auto flex flex-col">
              <h2 className="text-3xl font-bold mb-4">{selectedProject.name}</h2>
              <p className="mb-4 text-gray-700">{selectedProject.description}</p>

              {selectedProject.category && (
                <p className="mb-2 text-sm text-gray-600">
                  <span className="font-semibold">Category:</span> {selectedProject.category}
                </p>
              )}

              {selectedProject.donation_goal !== undefined && (
                <p className="mb-1 text-sm font-semibold">Goal: ${selectedProject.donation_goal}</p>
              )}
              {selectedProject.donation_raised !== undefined && (
                <p className="mb-4 text-sm text-green-600 font-semibold">
                  Raised: ${selectedProject.donation_raised}
                </p>
              )}

              
            </div>

            {/* Right Column - Media / PDF Viewer */}
            <div className="w-full sm:w-1/2 p-6 flex flex-col items-center bg-gray-50 overflow-hidden">
              {[
                ...(selectedProject.cover_image ? [selectedProject.cover_image] : []),
                ...(selectedProject.media || []),
                ...(selectedProject.pdf_document ? [selectedProject.pdf_document] : []),
              ].length > 0 && (
                  <div className="flex flex-col items-center w-full h-full">
                    <div className="relative w-full h-[50vh] flex items-center justify-center">

                      {/* Previous Button */}
                      <button
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-white bg-black bg-opacity-50 p-2 rounded-full z-10 hover:bg-opacity-75"
                        onClick={handlePrevMedia}
                      >
                        ‹
                      </button>

                      {/* Media or PDF */}
                      {[
                        ...(selectedProject.cover_image ? [selectedProject.cover_image] : []),
                        ...(selectedProject.media || []),
                        ...(selectedProject.pdf_document ? [selectedProject.pdf_document] : []),
                      ][currentMediaIndex].endsWith('.pdf') ? (
                        <iframe
                          src={encodeURI(
                            [
                              ...(selectedProject.cover_image ? [selectedProject.cover_image] : []),
                              ...(selectedProject.media || []),
                              ...(selectedProject.pdf_document ? [selectedProject.pdf_document] : []),
                            ][currentMediaIndex]
                          )}
                          title="Project PDF"
                          className="w-full h-full border rounded"
                        />
                      ) : (
                        <img
                          src={
                            [
                              ...(selectedProject.cover_image ? [selectedProject.cover_image] : []),
                              ...(selectedProject.media || []),
                              ...(selectedProject.pdf_document ? [selectedProject.pdf_document] : []),
                            ][currentMediaIndex]
                          }
                          alt={`media-${currentMediaIndex}`}
                          className="max-h-full max-w-full object-contain rounded"
                        />
                      )}

                      {/* Next Button */}
                      <button
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-white bg-black bg-opacity-50 p-2 rounded-full z-10 hover:bg-opacity-75"
                        onClick={handleNextMedia}
                      >
                        ›
                      </button>
                    </div>

                    {/* Open PDF in New Tab */}
                    {selectedProject.pdf_document && currentMediaIndex === ([...(selectedProject.cover_image ? [selectedProject.cover_image] : []), ...(selectedProject.media || [])].length) && (
                      <a
                        href={encodeURI(selectedProject.pdf_document)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                      >
                        Open PDF in New Tab
                      </a>
                    )}
                  </div>
                )}

                {/* Media Thumbnails */}
              <div className="flex gap-2 overflow-x-auto py-2">
                {[
                  ...(selectedProject.cover_image ? [selectedProject.cover_image] : []),
                  ...(selectedProject.media || []),
                  ...(selectedProject.pdf_document ? [selectedProject.pdf_document] : []),
                ].map((url, idx) => (
                  <div
                    key={idx}
                    className={`w-16 h-16 flex items-center justify-center rounded border-2 flex-shrink-0 cursor-pointer overflow-hidden ${idx === currentMediaIndex ? 'border-blue-500' : 'border-gray-200'}`}
                    onClick={() => setCurrentMediaIndex(idx)}
                  >
                    {url.endsWith('.pdf') ? (
                      <div className="text-green-600 font-bold text-sm">PDF</div>
                    ) : (
                      <img
                        src={url}
                        alt={`thumb-${idx}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            

          </div>
        </div>
      )}



      {/* Delete Modal */}
      <Modal show={showDeleteConfirm} size="md" onClose={() => setShowDeleteConfirm(false)}>
        <Modal.Header>Confirm Delete</Modal.Header>
        <Modal.Body>
          <p>Are you sure you want to delete the project "{selectedProject?.name}"?</p>
          <p className="mt-2 text-sm text-gray-600">
            It will be removed from the website and can't receive donations. Its donation history and
            files are kept, and you can restore it from "Show deleted".
          </p>
          {formError && (
            <Alert color="failure" className="mt-4">
              {formError}
            </Alert>
          )}
          <div className="mt-4 flex gap-3">
            <Button color="failure" onClick={handleDeleteProject} isProcessing={loadingBtn}>
              Yes, Delete
            </Button>
            <Button color="gray" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </CardBox>
  );
};

export default Projects;
