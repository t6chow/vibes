import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { type LocalResource } from "@shared/schema";
import { 
  MapPin, 
  Phone, 
  Globe, 
  Mail, 
  Clock, 
  Star, 
  Heart, 
  Search,
  Filter,
  Users,
  Shield,
  Accessibility,
  Languages,
  MessageSquare,
  ThumbsUp,
  ThumbsDown
} from "lucide-react";

const CATEGORIES = [
  { value: "housing", label: "Housing" },
  { value: "healthcare", label: "Healthcare" },
  { value: "employment", label: "Employment" },
  { value: "legal", label: "Legal Aid" },
  { value: "benefits", label: "Benefits" },
  { value: "education", label: "Education" },
  { value: "transportation", label: "Transportation" },
  { value: "mental_health", label: "Mental Health" },
  { value: "substance_abuse", label: "Substance Abuse" },
  { value: "family", label: "Family Services" }
];

export default function ResourcesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedZipCode, setSelectedZipCode] = useState("");
  const [selectedResource, setSelectedResource] = useState<LocalResource | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({
    rating: 5,
    comment: "",
    wouldRecommend: true
  });
  const [activeTab, setActiveTab] = useState("all");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Query to get all resources with filters
  const { data: resources = [], isLoading } = useQuery({
    queryKey: ['/api/resources', selectedCategory, selectedCity, selectedZipCode, searchTerm],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedCategory && selectedCategory !== "all") params.append('category', selectedCategory);
      if (selectedCity) params.append('city', selectedCity);
      if (selectedZipCode) params.append('zipCode', selectedZipCode);
      if (searchTerm) params.append('search', searchTerm);
      
      return fetch(`/api/resources?${params.toString()}`).then(res => res.json());
    }
  });

  // Query to get saved resources
  const { data: savedResources = [] } = useQuery<LocalResource[]>({
    queryKey: ['/api/user/saved-resources'],
    enabled: activeTab === "saved"
  });

  // Query to get resource reviews
  const { data: reviews = [] } = useQuery<any[]>({
    queryKey: ['/api/resources', selectedResource?.id, 'reviews'],
    enabled: !!selectedResource
  });

  // Mutation to save/unsave resource
  const saveResourceMutation = useMutation({
    mutationFn: (resourceId: string) => 
      apiRequest(`/api/resources/${resourceId}/save`, 'POST'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/saved-resources'] });
      toast({ title: "Resource saved successfully" });
    }
  });

  // Mutation to create review
  const createReviewMutation = useMutation({
    mutationFn: (data: { resourceId: string; rating: number; comment: string; wouldRecommend: boolean }) =>
      apiRequest(`/api/resources/${data.resourceId}/reviews`, 'POST', {
        rating: data.rating,
        comment: data.comment,
        wouldRecommend: data.wouldRecommend
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resources', selectedResource?.id, 'reviews'] });
      setShowReviewForm(false);
      setReviewData({ rating: 5, comment: "", wouldRecommend: true });
      toast({ title: "Review submitted successfully" });
    }
  });

  const handleSearch = () => {
    // Search is triggered automatically by query dependency changes
  };

  const handleSaveResource = (resourceId: string) => {
    saveResourceMutation.mutate(resourceId);
  };

  const handleSubmitReview = () => {
    if (!selectedResource) return;
    createReviewMutation.mutate({
      resourceId: selectedResource.id,
      ...reviewData
    });
  };

  const renderStars = (rating: number | null) => {
    const stars = [];
    const safeRating = rating || 0;
    const fullStars = Math.floor(safeRating / 10);
    const hasHalfStar = (safeRating % 10) >= 5;
    
    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<Star key={i} className="w-4 h-4 fill-yellow-400/50 text-yellow-400" />);
      } else {
        stars.push(<Star key={i} className="w-4 h-4 text-gray-300" />);
      }
    }
    
    return stars;
  };

  const ResourceCard = ({ resource }: { resource: LocalResource }) => {
    const isSaved = savedResources.some((saved: any) => saved.id === resource.id);
    
    return (
      <Card className="hover:shadow-lg transition-shadow cursor-pointer">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <CardTitle className="text-lg flex items-center gap-2">
                {resource.name}
                {resource.isVerified && (
                  <Shield className="w-4 h-4 text-green-600" />
                )}
              </CardTitle>
              <CardDescription className="text-sm mt-1">
                {resource.description}
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleSaveResource(resource.id);
              }}
              className={isSaved ? "text-red-600" : "text-gray-400"}
            >
              <Heart className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gray-500" />
              <span>{resource.address}, {resource.city}, {resource.state} {resource.zipCode}</span>
            </div>
            
            {resource.phoneNumber && (
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gray-500" />
                <span>{resource.phoneNumber}</span>
              </div>
            )}
            
            {resource.hours && (
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-500" />
                <span>{resource.hours}</span>
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-gray-500" />
              <div className="flex items-center gap-1">
                {renderStars(resource.rating)}
                <span className="text-gray-600 ml-1">
                  ({((resource.rating || 0) / 10).toFixed(1)}/5)
                </span>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-1 mt-2">
              <Badge variant="secondary">{CATEGORIES.find(c => c.value === resource.category)?.label}</Badge>
              {resource.services?.slice(0, 2).map((service, idx) => (
                <Badge key={idx} variant="outline" className="text-xs">
                  {service}
                </Badge>
              ))}
            </div>
            
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full mt-3"
              onClick={() => setSelectedResource(resource)}
            >
              View Details
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  const ResourceDetailDialog = () => {
    if (!selectedResource) return null;

    return (
      <Dialog open={!!selectedResource} onOpenChange={() => setSelectedResource(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedResource.name}
              {selectedResource.isVerified && (
                <Shield className="w-5 h-5 text-green-600" />
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedResource.description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Contact Information */}
            <div className="space-y-2">
              <h3 className="font-semibold">Contact Information</h3>
              <div className="grid gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-500" />
                  <span>{selectedResource.address}, {selectedResource.city}, {selectedResource.state} {selectedResource.zipCode}</span>
                </div>
                
                {selectedResource.phoneNumber && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-500" />
                    <a href={`tel:${selectedResource.phoneNumber}`} className="text-blue-600 hover:underline">
                      {selectedResource.phoneNumber}
                    </a>
                  </div>
                )}
                
                {selectedResource.website && (
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-gray-500" />
                    <a href={selectedResource.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      Visit Website
                    </a>
                  </div>
                )}
                
                {selectedResource.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-500" />
                    <a href={`mailto:${selectedResource.email}`} className="text-blue-600 hover:underline">
                      {selectedResource.email}
                    </a>
                  </div>
                )}
                
                {selectedResource.hours && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-500" />
                    <span>{selectedResource.hours}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Services */}
            {selectedResource.services && selectedResource.services.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold">Services</h3>
                <div className="flex flex-wrap gap-1">
                  {selectedResource.services.map((service, idx) => (
                    <Badge key={idx} variant="outline">
                      {service}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Eligibility */}
            {selectedResource.eligibilityRequirements && (
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Eligibility Requirements
                </h3>
                <p className="text-sm text-gray-600">{selectedResource.eligibilityRequirements}</p>
              </div>
            )}

            {/* Languages & Accessibility */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedResource.languages && selectedResource.languages.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Languages className="w-4 h-4" />
                    Languages
                  </h3>
                  <div className="flex flex-wrap gap-1">
                    {selectedResource.languages.map((lang, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {lang}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedResource.accessibility && (
                <div className="space-y-2">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Accessibility className="w-4 h-4" />
                    Accessibility
                  </h3>
                  <p className="text-sm text-gray-600">{selectedResource.accessibility}</p>
                </div>
              )}
            </div>

            {/* Rating & Reviews */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Reviews
                </h3>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {renderStars(selectedResource.rating)}
                    <span className="text-sm text-gray-600 ml-1">
                      ({((selectedResource.rating || 0) / 10).toFixed(1)}/5)
                    </span>
                  </div>
                  <Button size="sm" onClick={() => setShowReviewForm(true)}>
                    Write Review
                  </Button>
                </div>
              </div>

              {/* Review Form */}
              {showReviewForm && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Write a Review</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Rating</Label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-6 h-6 cursor-pointer ${
                              star <= reviewData.rating 
                                ? "fill-yellow-400 text-yellow-400" 
                                : "text-gray-300"
                            }`}
                            onClick={() => setReviewData({ ...reviewData, rating: star })}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Comment</Label>
                      <Textarea
                        value={reviewData.comment}
                        onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                        placeholder="Share your experience with this resource..."
                        rows={3}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="recommend"
                        checked={reviewData.wouldRecommend}
                        onChange={(e) => setReviewData({ ...reviewData, wouldRecommend: e.target.checked })}
                      />
                      <Label htmlFor="recommend">I would recommend this resource</Label>
                    </div>

                    <div className="flex gap-2">
                      <Button 
                        onClick={handleSubmitReview}
                        disabled={createReviewMutation.isPending}
                      >
                        {createReviewMutation.isPending ? "Submitting..." : "Submit Review"}
                      </Button>
                      <Button variant="outline" onClick={() => setShowReviewForm(false)}>
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Existing Reviews */}
              <div className="space-y-3">
                {reviews.map((review: any) => (
                  <Card key={review.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            {renderStars(review.rating * 10)}
                            <span className="text-sm text-gray-600">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {review.comment && (
                            <p className="text-sm text-gray-700">{review.comment}</p>
                          )}
                          {review.wouldRecommend && (
                            <div className="flex items-center gap-1 text-green-600">
                              <ThumbsUp className="w-3 h-3" />
                              <span className="text-xs">Recommends this resource</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Save Button */}
            <div className="flex gap-2 pt-4 border-t">
              <Button 
                className="flex-1"
                onClick={() => handleSaveResource(selectedResource.id)}
              >
                <Heart className="w-4 h-4 mr-2" />
                Save Resource
              </Button>
              <Button variant="outline" onClick={() => setSelectedResource(null)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Local Resources</h1>
          <p className="text-gray-600">
            Find local services and support in your area
          </p>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search resources..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {CATEGORIES.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>City</Label>
                <Input
                  placeholder="Enter city"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>ZIP Code</Label>
                <Input
                  placeholder="Enter ZIP"
                  value={selectedZipCode}
                  onChange={(e) => setSelectedZipCode(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all">All Resources</TabsTrigger>
            <TabsTrigger value="saved">Saved Resources</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="h-3 bg-gray-200 rounded"></div>
                        <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {resources.map((resource: LocalResource) => (
                  <ResourceCard key={resource.id} resource={resource} />
                ))}
              </div>
            )}

            {!isLoading && resources.length === 0 && (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-gray-600">No resources found matching your criteria.</p>
                  <p className="text-sm text-gray-500 mt-2">Try adjusting your search filters.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="saved" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedResources.map((resource: LocalResource) => (
                <ResourceCard key={resource.id} resource={resource} />
              ))}
            </div>

            {savedResources.length === 0 && (
              <Card>
                <CardContent className="text-center py-8">
                  <Heart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600">No saved resources yet.</p>
                  <p className="text-sm text-gray-500 mt-2">Save resources to access them quickly later.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <ResourceDetailDialog />
    </div>
  );
}